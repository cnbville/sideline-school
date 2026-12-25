"""dsstore.py <out file>: how the disk image's window looks: two large icons side by side, no toolbar."""
import sys
from ds_store import DSStore
with DSStore.open(sys.argv[1], 'w+') as d:
    d['.']['vSrn'] = ('long', 1)
    d['.']['bwsp'] = {'ShowStatusBar': False, 'ContainerShowSidebar': False, 'PreviewPaneVisibility': False, 'SidebarWidth': 180, 'ShowTabView': False, 'ShowToolbar': False, 'ShowPathbar': False, 'ShowSidebar': False, 'WindowBounds': '{{200, 160}, {580, 400}}'}
    d['.']['icvp'] = {'viewOptionsVersion': 1, 'backgroundType': 0, 'backgroundColorRed': 1.0, 'backgroundColorGreen': 1.0, 'backgroundColorBlue': 1.0, 'gridOffsetX': 0.0, 'gridOffsetY': 0.0, 'gridSpacing': 100.0, 'arrangeBy': 'none', 'showIconPreview': True, 'showItemInfo': False, 'labelOnBottom': True, 'textSize': 14.0, 'iconSize': 128.0, 'scrollPositionX': 0.0, 'scrollPositionY': 0.0}
    d['.']['icvl'] = (b'type', b'icnv')
    d['Sideline School.app']['Iloc'] = (155, 175)
    d['Applications']['Iloc'] = (425, 175)
