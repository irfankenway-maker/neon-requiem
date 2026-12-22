#!/usr/bin/env python3
"""Copies the capsule, wide capsule, hero and logo into Steam for the Neon Requiem shortcut."""
import glob, os, re, shutil, struct, sys
here = os.path.join(os.path.dirname(os.path.realpath(__file__)), 'art')
home = os.path.expanduser('~'); seen, done = set(), 0
for root in ('.local/share/Steam', '.steam/steam', '.steam/root'):
    for vdf in glob.glob(os.path.join(home, root, 'userdata', '*', 'config', 'shortcuts.vdf')):
        real = os.path.realpath(vdf)
        if real in seen: continue
        seen.add(real); data = open(real, 'rb').read()
        for m in re.finditer(rb'\x02appid\x00(.{4})\x01appname\x00([^\x00]*)\x00\x01exe\x00([^\x00]*)\x00', data, re.S | re.I):
            if b'neonrequiem' not in (m[2] + m[3]).lower().replace(b' ', b''): continue
            app = struct.unpack('<I', m[1])[0]; grid = os.path.join(os.path.dirname(real), 'grid'); os.makedirs(grid, exist_ok=True)
            for src, end in (('capsule', 'p'), ('wide-capsule', ''), ('hero-banner', '_hero'), ('logo', '_logo')):
                shutil.copyfile(os.path.join(here, src + '.png'), os.path.join(grid, f'{app}{end}.png'))
            done += 1
print('Artwork added. Restart Steam, or go back to Gaming Mode, to see it.' if done else 'Neon Requiem is not in Steam yet. Right-click NeonRequiem, choose Add to Steam, then run this again.')
sys.exit(0 if done else 1)
