// The Mac app of a school: one window with the Mac's own web engine around the site that also runs in the browser,
// and an updater that fetches new versions of the school from its releases on GitHub.
//
// The site is not a folder in the app. It is one file, school.pack, with every page inside (see build.py). The app brings the
// pack it was built with. When GitHub has a newer one, the app fetches it, checks it and keeps it in
// ~/Library/Application Support/<id of the app>/. From then on it shows that one. A version that does not start is put away
// again, and the last good one comes back. Now and then the app itself changes too; then it puts the new app in its own place.
//
// Nothing about one school is in this file: name, address and repository come from school.json by way of the Info.plist, the
// menu "Go" by way of the pack. Progress belongs to the id of the app and to the address of the page, so neither may change.
#import <Cocoa/Cocoa.h>
#import <CommonCrypto/CommonDigest.h>
#import <Security/Security.h>
#import <WebKit/WebKit.h>

static const NSTimeInterval Between = 15 * 60;   // how often the app looks for a new version while it is open
static const NSTimeInterval Again = 2 * 60;      // coming back to the window looks again, but not more often than this
static const int64_t Patience = 20;              // seconds a downloaded version has to show its first page, once it is in the window

// what happens is written to the error output, for the test and for looking into a problem
static void note(NSString *format, ...) NS_FORMAT_FUNCTION(1, 2);
static void note(NSString *format, ...) {
  va_list list; va_start(list, format);
  fprintf(stderr, "school: %s\n", [[NSString alloc] initWithFormat:format arguments:list].UTF8String); fflush(stderr);
  va_end(list);
}
static id setting(NSString *key) { return [NSBundle.mainBundle objectForInfoDictionaryKey:key]; }
static NSString *text(id value) { return [value isKindOfClass:NSString.class] ? value : @""; }
static NSInteger number(id value) { return [value isKindOfClass:NSNumber.class] ? [value integerValue] : 0; }
// 3.7.10 is newer than 3.7.9
static BOOL newer(NSString *a, NSString *b) { return [a compare:b options:NSNumericSearch] == NSOrderedDescending; }
static NSString *sha256(NSData *data) {
  unsigned char sum[CC_SHA256_DIGEST_LENGTH]; CC_SHA256(data.bytes, (CC_LONG)data.length, sum);
  NSMutableString *hex = [NSMutableString string]; for (size_t i = 0; i < sizeof sum; i++) [hex appendFormat:@"%02x", sum[i]];
  return hex;
}

#pragma mark - One version of the school

@interface Pack : NSObject
@property (nonatomic, readonly) NSString *version, *date;
@property (nonatomic, readonly) NSDictionary<NSString *, NSData *> *files;
@property (nonatomic, readonly) NSArray *menu;   // groups of [title, page, key]
@end

@implementation Pack
// nil when the data is not a whole pack
+ (Pack *)packWithData:(NSData *)data {
  NSData *list = [data decompressedDataUsingAlgorithm:NSDataCompressionAlgorithmZlib error:nil];
  NSDictionary *d = list ? [NSPropertyListSerialization propertyListWithData:list options:NSPropertyListImmutable format:nil error:nil] : nil;
  if (![d isKindOfClass:NSDictionary.class] || !text(d[@"version"]).length) return nil;
  NSDictionary *files = d[@"files"];
  if (![files isKindOfClass:NSDictionary.class] || ![files[@"index.html"] isKindOfClass:NSData.class]) return nil;
  Pack *p = [Pack new];
  p->_version = d[@"version"]; p->_date = text(d[@"date"]); p->_files = files; p->_menu = [d[@"menu"] isKindOfClass:NSArray.class] ? d[@"menu"] : @[];
  return p;
}
@end

#pragma mark - The updater

@interface Updater : NSObject
@property (nonatomic, readonly) Pack *builtIn, *ready;       // the version in the app, and a newer one that waits to be shown
@property (nonatomic, readonly) BOOL busy;                   // looking or fetching right now
@property (nonatomic, readonly) NSDate *looked;              // when GitHub answered the last time
@property (nonatomic, readonly) NSString *failed, *skipped;  // why the last look did not work; a version that did not start here
@property (nonatomic, readonly) NSURL *folder;               // where all this is kept on this Mac
@property (nonatomic, readonly) NSString *app;               // a newer app: "next" (in its place, runs from the next start on) or "hand" (has to be downloaded)
@property (nonatomic, copy) void (^changed)(void);
@end

@implementation Updater {
  NSURLSession *_session;
  NSURL *_feed;
  NSDate *_asked;
  NSInteger _level, _done;   // the level of this app, and the newest level that was taken care of
}

- (instancetype)init {
  if (!(self = [super init])) return nil;
  NSUserDefaults *kept = NSUserDefaults.standardUserDefaults;
  NSURLSessionConfiguration *c = NSURLSessionConfiguration.ephemeralSessionConfiguration;
  c.requestCachePolicy = NSURLRequestReloadIgnoringLocalCacheData; c.timeoutIntervalForRequest = 30; c.timeoutIntervalForResource = 15 * 60;
  _session = [NSURLSession sessionWithConfiguration:c delegate:nil delegateQueue:NSOperationQueue.mainQueue];
  // the test gives another address when it starts the app: open School.app --args -feed http://127.0.0.1:8000/update.json
  _feed = [NSURL URLWithString:text([kept volatileDomainForName:NSArgumentDomain][@"feed"])];
  if (!_feed.host) _feed = [NSURL URLWithString:setting(@"SchoolFeed")];
  _folder = [[NSFileManager.defaultManager URLForDirectory:NSApplicationSupportDirectory inDomain:NSUserDomainMask appropriateForURL:nil create:YES error:nil] URLByAppendingPathComponent:NSBundle.mainBundle.bundleIdentifier isDirectory:YES];
  _level = _done = number(setting(@"SchoolLevel"));
  _builtIn = [Pack packWithData:[NSData dataWithContentsOfURL:[NSBundle.mainBundle URLForResource:@"school" withExtension:@"pack"]]];
  _looked = [kept objectForKey:@"looked"]; _failed = @""; _app = @""; _skipped = @"";
  for (NSString *version in self.bad) if (newer(version, self.newest.version)) _skipped = version;
  return self;
}

/* ---------- the versions on this Mac ---------- */
- (NSArray<NSURL *> *)packs {
  NSArray *all = [NSFileManager.defaultManager contentsOfDirectoryAtURL:_folder includingPropertiesForKeys:nil options:0 error:nil];
  return [all filteredArrayUsingPredicate:[NSPredicate predicateWithFormat:@"pathExtension == 'pack'"]];
}
- (NSArray<NSString *> *)bad { return [NSUserDefaults.standardUserDefaults stringArrayForKey:@"bad"] ?: @[]; }

// the newest version that is here and is not known to fail
- (Pack *)newest {
  Pack *best = self.builtIn;
  for (NSURL *file in self.packs) {
    NSString *version = file.URLByDeletingPathExtension.lastPathComponent;
    if ((best && !newer(version, best.version)) || [self.bad containsObject:version]) continue;
    Pack *pack = [Pack packWithData:[NSData dataWithContentsOfURL:file]];
    if ([pack.version isEqual:version]) best = pack;
  }
  return best;
}
// this version showed its first page: the older ones are not needed any more, and what failed before it is history
- (void)works:(Pack *)pack {
  if (_skipped.length && !newer(_skipped, pack.version)) _skipped = @"";
  for (NSURL *file in self.packs) if (!newer(file.URLByDeletingPathExtension.lastPathComponent, pack.version) && ![file.lastPathComponent isEqual:[pack.version stringByAppendingString:@".pack"]]) [NSFileManager.defaultManager removeItemAtURL:file error:nil];
}
// this version did not: never again
- (void)fails:(Pack *)pack {
  [NSUserDefaults.standardUserDefaults setObject:[self.bad arrayByAddingObject:pack.version] forKey:@"bad"]; _skipped = pack.version;
  [NSFileManager.defaultManager removeItemAtURL:[_folder URLByAppendingPathComponent:[pack.version stringByAppendingString:@".pack"]] error:nil];
}
- (Pack *)take { Pack *p = _ready; _ready = nil; return p; }

/* ---------- looking on GitHub ---------- */
- (void)lookIfDue { if (!_asked || -_asked.timeIntervalSinceNow > Again) [self look]; }

- (void)look {
  if (_busy) return;
  _busy = YES; _asked = NSDate.date; _failed = @""; self.changed();
  [self fetch:_feed then:^(NSData *data, NSString *why) {
    NSDictionary *news = data ? [NSJSONSerialization JSONObjectWithData:data options:0 error:nil] : nil;
    BOOL clear = [news isKindOfClass:NSDictionary.class] && text(news[@"version"]).length && [news[@"pack"] isKindOfClass:NSDictionary.class];
    if (!clear) return [self end:data ? @"GitHub sent something this app does not understand." : why];
    self->_looked = NSDate.date; [NSUserDefaults.standardUserDefaults setObject:self->_looked forKey:@"looked"];
    [self takePack:news then:^(NSString *why) {
      if (why) return [self end:why];
      [self takeApp:news[@"app"] then:^{ [self end:@""]; }];
    }];
  }];
}
- (void)end:(NSString *)why { _busy = NO; _failed = why; if (why.length) note(@"looking failed: %@", why); self.changed(); }

- (void)takePack:(NSDictionary *)news then:(void (^)(NSString *why))then {
  NSString *version = news[@"version"];
  note(@"newest %@", version);
  if (!newer(version, (_ready ?: self.newest).version) || [self.bad containsObject:version]) return then(nil);
  [self fetchPart:news[@"pack"] then:^(NSData *data, NSString *why) {
    if (!data) return then(why);
    if (![[Pack packWithData:data].version isEqual:version]) return then(@"The new version was not complete, so nothing was changed.");
    NSURL *file = [self->_folder URLByAppendingPathComponent:[version stringByAppendingString:@".pack"]];
    [NSFileManager.defaultManager createDirectoryAtURL:self->_folder withIntermediateDirectories:YES attributes:nil error:nil];
    if (![data writeToURL:file options:NSDataWritingAtomic error:nil]) return then(@"The new version could not be saved on this Mac.");
    note(@"kept %@", version);
    self->_ready = [Pack packWithData:data]; then(nil);
  }];
}

/* ---------- a newer app ---------- */
- (void)takeApp:(NSDictionary *)app then:(void (^)(void))then {
  NSInteger level = [app isKindOfClass:NSDictionary.class] ? number(app[@"level"]) : 0;
  if (level <= _done) return then();
  _done = level;
  // what could not be put in its place once is not tried again at every start: a Mac that forbids it says so every time
  NSUserDefaults *kept = NSUserDefaults.standardUserDefaults;
  if (level <= [kept integerForKey:@"stuck"]) { note(@"app %ld did not work before", level); _app = @"hand"; return then(); }
  // started from the disk image or from a folder that only an administrator may change, the app can not replace itself
  NSString *mine = NSBundle.mainBundle.bundlePath; NSFileManager *files = NSFileManager.defaultManager;
  if ([mine containsString:@"/AppTranslocation/"] || ![files isWritableFileAtPath:mine] || ![files isWritableFileAtPath:mine.stringByDeletingLastPathComponent]) { note(@"app %ld has to be downloaded by hand", level); _app = @"hand"; return then(); }
  [self fetchPart:app then:^(NSData *zip, NSString *why) {
    if (!zip) { note(@"app %ld: %@", level, why); self->_done = self->_level; return then(); }   // the next look tries again
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_UTILITY, 0), ^{
      NSString *why = [self place:zip level:level];
      dispatch_async(dispatch_get_main_queue(), ^{
        self->_app = why ? @"hand" : @"next"; note(@"app %ld %@", level, why ?: @"is in its place"); if (why) [kept setInteger:level forKey:@"stuck"]; then();
      });
    });
  }];
}
// puts the new app where this one is. This run goes on with the old one; the next start is the new one
- (NSString *)place:(NSData *)zip level:(NSInteger)level {
  NSFileManager *files = NSFileManager.defaultManager; NSURL *mine = NSBundle.mainBundle.bundleURL; NSError *error = nil;
  // a folder on the same disk, so that the exchange is a single step
  NSURL *room = [files URLForDirectory:NSItemReplacementDirectory inDomain:NSUserDomainMask appropriateForURL:mine create:YES error:&error];
  if (!room) return error.localizedDescription;
  NSString *why = @"was not in the download"; NSURL *file = [room URLByAppendingPathComponent:@"app.zip"], *out = [room URLByAppendingPathComponent:@"new" isDirectory:YES];
  NSTask *unpack = [NSTask new]; unpack.executableURL = [NSURL fileURLWithPath:@"/usr/bin/ditto"]; unpack.arguments = @[@"-xk", file.path, out.path];
  if ([zip writeToURL:file options:0 error:&error] && [unpack launchAndReturnError:&error]) {
    [unpack waitUntilExit];
    for (NSURL *app in [files contentsOfDirectoryAtURL:out includingPropertiesForKeys:nil options:0 error:nil]) {
      if (![app.pathExtension isEqual:@"app"]) continue;
      NSDictionary *info = [NSDictionary dictionaryWithContentsOfURL:[app URLByAppendingPathComponent:@"Contents/Info.plist"]]; SecStaticCodeRef code = NULL;
      BOOL whole = SecStaticCodeCreateWithPath((__bridge CFURLRef)app, kSecCSDefaultFlags, &code) == errSecSuccess && SecStaticCodeCheckValidity(code, kSecCSCheckAllArchitectures | kSecCSStrictValidate, NULL) == errSecSuccess;
      if (code) CFRelease(code);
      if (!whole) why = @"is damaged";
      else if (![info[@"CFBundleIdentifier"] isEqual:NSBundle.mainBundle.bundleIdentifier] || number(info[@"SchoolLevel"]) != level) why = @"is not the one that was announced";
      else why = [files replaceItemAtURL:mine withItemAtURL:app backupItemName:nil options:NSFileManagerItemReplacementUsingNewMetadataOnly resultingItemURL:nil error:&error] ? nil : error.localizedDescription;
      break;
    }
  } else why = error.localizedDescription;
  [files removeItemAtURL:room error:nil];
  return why;
}

/* ---------- downloads ---------- */
// a part of a release: { file, size, sha256 }. Its address is relative to the feed, and it has to come from the same place
- (void)fetchPart:(NSDictionary *)part then:(void (^)(NSData *data, NSString *why))then {
  NSURL *url = [NSURL URLWithString:text(part[@"file"]) relativeToURL:_feed].absoluteURL;
  if (!text(part[@"file"]).length || ![url.scheme isEqual:_feed.scheme] || ![url.host isEqual:_feed.host]) return then(nil, @"GitHub sent something this app does not understand.");
  [self fetch:url then:^(NSData *data, NSString *why) {
    if (data && ((NSInteger)data.length != number(part[@"size"]) || ![sha256(data) isEqual:part[@"sha256"]])) { data = nil; why = @"The download was damaged, so nothing was changed."; }
    then(data, why);
  }];
}
- (void)fetch:(NSURL *)url then:(void (^)(NSData *data, NSString *why))then {
  [[_session dataTaskWithURL:url completionHandler:^(NSData *data, NSURLResponse *answer, NSError *error) {
    NSInteger code = [answer isKindOfClass:NSHTTPURLResponse.class] ? ((NSHTTPURLResponse *)answer).statusCode : 0;
    if (error) then(nil, @"GitHub did not answer. The school works without internet and looks again later.");
    else if (code != 200) then(nil, [NSString stringWithFormat:@"GitHub answered with error %ld. The school looks again later.", code]);
    else then(data, nil);
  }] resume];
}
@end

#pragma mark - The app

@interface School : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKURLSchemeHandler>
@end

@implementation School {
  NSString *_name;
  NSURL *_address;
  NSWindow *_window;
  WKWebView *_web;
  Updater *_updater;
  Pack *_pack;                       // the version in the window
  WKNavigation *_load;
  BOOL _any, _own;                   // there is a page in the window; it belongs to this version. Until then the one before is still there, and may still be talking
  BOOL _started, _updated, _asked;   // it shows its first page; it is the first time here; somebody waits for an answer from the menu
  NSInteger _turn, _tries;           // counts the versions that were shown, and how often this one was asked for
  dispatch_source_t _quit;
  NSURL *_copy;                      // the app's own copy of what the page has saved
}

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
  _name = setting(@"CFBundleName"); _address = [NSURL URLWithString:setting(@"SchoolAddress")];
  _updater = [Updater new]; __weak School *me = self; _updater.changed = ^{ [me news]; };
  _copy = [_updater.folder URLByAppendingPathComponent:@"progress.json"];
  [self openWindow];
  Pack *pack = _updater.newest;
  if (!pack) { [self say:@"The app is damaged" more:@"Please download it again." buttons:@[@"Quit"] then:^(NSInteger _) { [NSApp terminate:nil]; }]; return; }
  [self show:pack];
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 2 * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ [self->_updater lookIfDue]; });
  [NSTimer scheduledTimerWithTimeInterval:Between repeats:YES block:^(NSTimer *_) { [self->_updater lookIfDue]; }].tolerance = 60;
  // being asked to stop by the system is the same as Quit: what was saved last gets written
  signal(SIGTERM, SIG_IGN); _quit = dispatch_source_create(DISPATCH_SOURCE_TYPE_SIGNAL, SIGTERM, 0, dispatch_get_main_queue());
  dispatch_source_set_event_handler(_quit, ^{ [NSApp terminate:nil]; }); dispatch_resume(_quit);
}
- (void)applicationDidBecomeActive:(NSNotification *)notification { if (_started) [_updater lookIfDue]; }
- (void)applicationDidResignActive:(NSNotification *)notification { [self copyProgress:nil]; }
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app {
  if (!_started) return NSTerminateNow;
  __block BOOL over = NO; void (^end)(void) = ^{ if (!over) { over = YES; [app replyToApplicationShouldTerminate:YES]; } };
  [self copyProgress:end]; dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), end);   // a page that hangs does not hold up the end
  return NSTerminateLater;
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app { return YES; }
- (BOOL)applicationSupportsSecureRestorableState:(NSApplication *)app { return YES; }

/* ---------- showing a version ---------- */
- (void)show:(Pack *)pack {
  _pack = pack; _own = _started = NO; [self buildMenu];
  NSString *last = [NSUserDefaults.standardUserDefaults stringForKey:@"shown"]; _updated = last && ![last isEqual:pack.version];
  note(@"shows %@", pack.version);
  _tries = 0; ++_turn; [self load];
}
// brings the version into the window
- (void)load {
  // a reload stays on the page and takes nothing from the version before
  _load = _any ? [_web reloadFromOrigin] : nil;
  if (!_load) { _load = [_web loadRequest:[NSURLRequest requestWithURL:[NSURL URLWithString:@"index.html" relativeToURL:_address].absoluteURL]]; return; }
  // When the page that is still there changes its address in the same moment, the web engine forgets the reload without a word (seen on macOS 26).
  // So the app asks again until the new page is there, and waits a little longer every time
  NSInteger turn = _turn; int64_t wait = 2 << MIN(_tries++, 4);
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, wait * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
    if (turn != self->_turn || self->_own) return;
    note(@"%@ did not come and is loaded again", self->_pack.version); [self load];
  });
}
// The version is in the window. One that does not show its first page in time is put away, and the last good one comes back
- (void)watch {
  NSInteger turn = _turn; Pack *pack = _pack;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, Patience * NSEC_PER_SEC), dispatch_get_main_queue(), ^{
    if (turn != self->_turn || self->_started || pack == self->_updater.builtIn) return;
    note(@"%@ did not start", pack.version);
    [self->_updater fails:pack]; [self show:self->_updater.newest];
  });
}
// the updater has something to say: to the page, and to somebody who asked in the menu
- (void)news {
  if (_updater.ready && !_started) return [self show:_updater.take];   // nobody can be in the middle of something
  if (_asked && !_updater.busy) {
    _asked = NO; NSString *version = _updater.ready.version;
    if (version) [self say:[NSString stringWithFormat:@"Version %@ is ready", version] more:@"Your progress stays as it is." buttons:@[@"Update Now", @"Later"] then:^(NSInteger button) { if (button == 0) [self use]; else [self tellPage]; }];
    else if (_updater.failed.length) [self say:@"No answer about a new version" more:_updater.failed buttons:@[@"OK"] then:nil];
    else [self say:@"You have the newest version" more:[NSString stringWithFormat:@"%@ %@", _name, _pack.version] buttons:@[@"OK"] then:nil];
    if (version) return;
  }
  if (_started) [self tellPage];
}
- (void)use { if (_updater.ready) [self show:_updater.take]; }
- (void)say:(NSString *)title more:(NSString *)more buttons:(NSArray *)buttons then:(void (^)(NSInteger button))then {
  NSAlert *a = [NSAlert new]; a.messageText = title; a.informativeText = more; for (NSString *b in buttons) [a addButtonWithTitle:b];
  [a beginSheetModalForWindow:_window completionHandler:^(NSModalResponse answer) { if (then) then(answer - NSAlertFirstButtonReturn); }];
}

/* ---------- a second copy of the progress ---------- */
// The web engine writes what the page saves to the disk a little later. When the app was quit and opened again right away, whole minutes of it were gone (seen on
// macOS 15). So the app keeps a copy of its own, and gives it back to the page when that is newer than what the page finds
- (void)copyProgress:(void (^)(void))then {
  if (!_started) { if (then) then(); return; }
  [_web evaluateJavaScript:@"localStorage.setItem('school-copy', Date.now()); JSON.stringify(localStorage)" completionHandler:^(id kept, NSError *error) {
    if (text(kept).length) { [NSFileManager.defaultManager createDirectoryAtURL:self->_updater.folder withIntermediateDirectories:YES attributes:nil error:nil]; [[kept dataUsingEncoding:NSUTF8StringEncoding] writeToURL:self->_copy options:NSDataWritingAtomic error:nil]; }
    if (then) then();
  }];
}
- (void)giveProgressBack {
  NSData *data = [NSData dataWithContentsOfURL:_copy]; if (![data length] || ![[NSJSONSerialization JSONObjectWithData:data options:0 error:nil] isKindOfClass:NSDictionary.class]) return;
  NSString *script = [NSString stringWithFormat:@"try { const copy = %@; if (+copy['school-copy'] > +(localStorage.getItem('school-copy') || 0)) for (const k in copy) localStorage.setItem(k, copy[k]); } catch (e) { }", [[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding]];
  [_web.configuration.userContentController addUserScript:[[WKUserScript alloc] initWithSource:[NSString stringWithFormat:@"{ %@ }", script] injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
}

/* ---------- talking with the page ---------- */
- (void)run:(NSString *)script { [_web evaluateJavaScript:script completionHandler:nil]; }
- (void)tellPage {
  NSDictionary *state = @{ @"version": _pack.version, @"date": _pack.date, @"ready": _updater.ready.version ?: @"", @"busy": @(_updater.busy), @"looked": @(floor(_updater.looked.timeIntervalSince1970)), @"failed": _updater.failed, @"skipped": _updater.skipped, @"app": _updater.app, @"updated": @(_updated) };
  _updated = NO;
  [self run:[NSString stringWithFormat:@"window.Update && Update.show(%@)", [[NSString alloc] initWithData:[NSJSONSerialization dataWithJSONObject:state options:0 error:nil] encoding:NSUTF8StringEncoding]]];
}
- (void)userContentController:(WKUserContentController *)pages didReceiveScriptMessage:(WKScriptMessage *)message {
  if (!_own) return;
  if ([message.name isEqual:@"keep"]) return [self keep:message.body];
  NSString *what = text(message.body);
  if ([what isEqual:@"started"]) {
    if (!_started) { _started = YES; note(@"started %@", _pack.version); [_updater works:_pack]; [NSUserDefaults.standardUserDefaults setObject:_pack.version forKey:@"shown"]; }
    [self tellPage];   // also when the same version was loaded again
  } else if ([what isEqual:@"look"]) [_updater look];
  else if ([what isEqual:@"use"]) [self use];
  else if ([what isEqual:@"download"]) [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:setting(@"SchoolDownload")]];
  else if ([what hasPrefix:@"note "]) note(@"page: %@", [what substringFromIndex:5]);
}
// the page hands over a file, such as a certificate: { name, data in base64 }. The student picks the place, and the page hears how it went
- (void)keep:(NSDictionary *)file {
  if (![file isKindOfClass:NSDictionary.class]) return;
  NSData *data = [[NSData alloc] initWithBase64EncodedString:text(file[@"data"]) options:0]; NSSavePanel *panel = NSSavePanel.savePanel;
  void (^answer)(NSString *) = ^(NSString *how) { [self run:[NSString stringWithFormat:@"window.Paper && Paper.kept('%@')", how]]; };
  if (!data.length || !text(file[@"name"]).length) return answer(@"no");
  panel.nameFieldStringValue = file[@"name"]; panel.canCreateDirectories = YES; panel.extensionHidden = NO;
  [panel beginSheetModalForWindow:_window completionHandler:^(NSModalResponse button) { answer(button != NSModalResponseOK ? @"declined" : [data writeToURL:panel.URL atomically:YES] ? @"kept" : @"no"); }];
}

/* ---------- the site's own address ---------- */
- (void)webView:(WKWebView *)view startURLSchemeTask:(id<WKURLSchemeTask>)task {
  static NSDictionary *types; if (!types) types = @{ @"html": @"text/html; charset=utf-8", @"css": @"text/css; charset=utf-8", @"js": @"text/javascript; charset=utf-8", @"json": @"application/json", @"txt": @"text/plain; charset=utf-8", @"woff2": @"font/woff2", @"png": @"image/png", @"jpg": @"image/jpeg", @"webp": @"image/webp", @"svg": @"image/svg+xml", @"mp3": @"audio/mpeg" };
  NSString *path = task.request.URL.path, *name = path.length > 1 ? [path substringFromIndex:1] : @"index.html"; NSData *data = _pack.files[name];
  NSDictionary *headers = !data ? @{} : @{
    @"Content-Type": types[name.pathExtension.lowercaseString] ?: @"application/octet-stream", @"Content-Length": @(data.length).stringValue, @"Cache-Control": @"no-store",
    // the page may load its own files and nothing else. Only the updater above talks to the outside
    @"Content-Security-Policy": @"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'" };
  [task didReceiveResponse:[[NSHTTPURLResponse alloc] initWithURL:task.request.URL statusCode:data ? 200 : 404 HTTPVersion:@"HTTP/1.1" headerFields:headers]];
  if (data) [task didReceiveData:data];
  [task didFinish];
}
- (void)webView:(WKWebView *)view stopURLSchemeTask:(id<WKURLSchemeTask>)task { }   // the answer above is always complete by then
// the window shows the school's own pages. A web link that the student clicks opens in the browser
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void (^)(WKNavigationActionPolicy))answer {
  NSURL *url = action.request.URL; BOOL own = [url.scheme isEqual:_address.scheme];
  if (!own && [url.scheme isEqual:@"https"] && action.navigationType == WKNavigationTypeLinkActivated) [NSWorkspace.sharedWorkspace openURL:url];
  answer(own ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)webView:(WKWebView *)view didCommitNavigation:(WKNavigation *)navigation { _any = YES; if (navigation == _load && !_own) { _own = YES; [self watch]; } }
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)view { note(@"the page crashed"); _own = NO; [self load]; }

/* ---------- the menu ---------- */
static NSMenu *submenu(NSMenu *bar, NSString *title) {
  NSMenuItem *holder = [NSMenuItem new]; NSMenu *m = [[NSMenu alloc] initWithTitle:title]; holder.submenu = m; [bar addItem:holder]; return m;
}
static NSMenuItem *item(NSMenu *m, NSString *title, SEL action, NSString *key) { return [m addItemWithTitle:title action:action keyEquivalent:key]; }   // keys go with Command
static void line(NSMenu *m) { [m addItem:NSMenuItem.separatorItem]; }

- (void)buildMenu {
  NSMenu *bar = [NSMenu new], *m = submenu(bar, _name);
  item(m, [@"About " stringByAppendingString:_name], @selector(about:), @""); item(m, @"Check for Updates…", @selector(checkForUpdates:), @""); line(m);
  item(m, [@"Hide " stringByAppendingString:_name], @selector(hide:), @"h"); item(m, @"Hide Others", @selector(hideOtherApplications:), @"h").keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagOption; item(m, @"Show All", @selector(unhideAllApplications:), @""); line(m);
  item(m, [@"Quit " stringByAppendingString:_name], @selector(terminate:), @"q");
  m = submenu(bar, @"Edit");
  item(m, @"Undo", @selector(undo:), @"z"); item(m, @"Redo", @selector(redo:), @"Z"); line(m);
  item(m, @"Cut", @selector(cut:), @"x"); item(m, @"Copy", @selector(copy:), @"c"); item(m, @"Paste", @selector(paste:), @"v"); item(m, @"Select All", @selector(selectAll:), @"a");
  m = submenu(bar, @"Go");
  for (NSArray *group in _pack.menu) {
    if (![group isKindOfClass:NSArray.class]) continue;
    for (NSArray *entry in group) if ([entry isKindOfClass:NSArray.class] && entry.count > 1) item(m, text(entry[0]), @selector(goTo:), entry.count > 2 ? text(entry[2]) : @"").representedObject = text(entry[1]);
    line(m);
  }
  item(m, @"Back", @selector(goBack:), @"["); item(m, @"Forward", @selector(goForward:), @"]");
  m = submenu(bar, @"View");
  item(m, @"Actual Size", @selector(actualSize:), @"0"); item(m, @"Zoom In", @selector(larger:), @"+"); item(m, @"Zoom Out", @selector(smaller:), @"-"); line(m);
  item(m, @"Enter Full Screen", @selector(toggleFullScreen:), @"f").keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagControl;
  m = submenu(bar, @"Window");
  item(m, @"Close", @selector(performClose:), @"w"); item(m, @"Minimize", @selector(performMiniaturize:), @"m"); item(m, @"Zoom", @selector(performZoom:), @""); line(m); item(m, @"Bring All to Front", @selector(arrangeInFront:), @"");
  NSApp.mainMenu = bar; NSApp.windowsMenu = m;
}
- (void)about:(id)sender { [NSApp orderFrontStandardAboutPanelWithOptions:@{ NSAboutPanelOptionApplicationVersion: _pack.version, NSAboutPanelOptionVersion: [NSString stringWithFormat:@"app %@", setting(@"SchoolLevel")] }]; }
- (void)checkForUpdates:(id)sender { _asked = YES; if (_updater.ready) [self news]; else [_updater look]; }
- (void)goTo:(NSMenuItem *)sender {
  NSData *page = [NSJSONSerialization dataWithJSONObject:sender.representedObject options:NSJSONWritingFragmentsAllowed error:nil];
  [self run:[NSString stringWithFormat:@"location.hash = %@", [[NSString alloc] initWithData:page encoding:NSUTF8StringEncoding]]];
}
- (void)actualSize:(id)sender { _web.pageZoom = 1; }
- (void)larger:(id)sender { _web.pageZoom = MIN(2.5, _web.pageZoom + .1); }
- (void)smaller:(id)sender { _web.pageZoom = MAX(.5, _web.pageZoom - .1); }

/* ---------- the window ---------- */
- (void)openWindow {
  // the first start: as large as is useful, and never larger than the screen. Later: as it was
  NSRect screen = NSScreen.mainScreen.visibleFrame, r = NSMakeRect(0, 0, 1320, 900); NSColor *ground = [NSColor colorWithSRGBRed:7 / 255. green:8 / 255. blue:11 / 255. alpha:1];
  if (screen.size.width > 500) r.size.width = MIN(r.size.width, screen.size.width - 40);
  if (screen.size.height > 500) r.size.height = MIN(r.size.height, screen.size.height - 60);
  NSWindow.allowsAutomaticWindowTabbing = NO;
  _window = [[NSWindow alloc] initWithContentRect:r styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
  _window.releasedWhenClosed = NO; _window.title = _name; _window.contentMinSize = NSMakeSize(400, 520);
  // the title bar has the school's own color: the site is dark
  _window.appearance = [NSAppearance appearanceNamed:NSAppearanceNameDarkAqua]; _window.titlebarAppearsTransparent = YES; _window.backgroundColor = ground;

  WKWebViewConfiguration *setup = [WKWebViewConfiguration new]; [setup setURLSchemeHandler:self forURLScheme:_address.scheme];
  [setup.userContentController addScriptMessageHandler:self name:@"keep"]; [setup.userContentController addScriptMessageHandler:self name:@"update"];
  _web = [[WKWebView alloc] initWithFrame:r configuration:setup]; _web.navigationDelegate = self; _web.allowsBackForwardNavigationGestures = YES;
  // no white flash before the first page is drawn, and none when the page is pulled past its end
  @try { [_web setValue:@NO forKey:@"drawsBackground"]; } @catch (NSException *e) { }
  _web.underPageBackgroundColor = ground;
  [self giveProgressBack];
  _window.contentView = _web; [_window center]; [_window setFrameUsingName:@"School"]; [_window setFrameAutosaveName:@"School"];
  [_window makeFirstResponder:_web]; [_window makeKeyAndOrderFront:nil];
  if (@available(macOS 14, *)) [NSApp activate]; else [NSApp activateIgnoringOtherApps:YES];
}
@end

int main(void) {
  @autoreleasepool {
    NSApplication *app = NSApplication.sharedApplication; static School *school; school = [School new];
    app.delegate = school; [app setActivationPolicy:NSApplicationActivationPolicyRegular]; [app run];
  }
  return 0;
}
