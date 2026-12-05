from pathlib import Path
import base64,json,re,shutil
here=Path(__file__).resolve().parent
packaged=(here/'kaynak').is_dir()
src=here/('kaynak' if packaged else 'dominion-full');out=here if packaged else here/'dominion-package'
out.mkdir(exist_ok=True)
if not packaged:shutil.copytree(src,out/'kaynak',dirs_exist_ok=True)
asset={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (src/'assets').glob('*.webp')}
html=(src/'index.html').read_text()
for css in ['style.css','css/command.css']:
 text=re.sub(r'assets/([a-z0-9-]+)\.webp',lambda m:asset[m[1]],(src/css).read_text())
 html=html.replace(f'<link rel="stylesheet" href="{css}">','<style>'+text+'</style>')
# The scripts that already use BB10 choose the embedded file automatically.
# Older V9 renderers get a data-URL equivalent at build time.
html=html.replace('<script src="engine.js"></script>','<script>const BB10='+json.dumps({k:v for k,v in asset.items() if k not in ('menu','cover9','cover10')},separators=(',',':'))+';</script><script src="engine.js"></script>')
sources=re.findall(r'<script src="([^"]+)"></script>',html)
for fname in sources:
 js=(src/fname).read_text()
 if fname in ('visuals.js','edition.js'):
  js=re.sub(r"'assets/'\+(\w+)\+'\.webp'",r'BB10[\1]',js)
  js=js.replace('assets/${pics[i]}.webp','${BB10[pics[i]]}').replace('assets/center${i}.webp',"${BB10['center'+i]}")
  assert 'assets/' not in js,fname
 html=html.replace(f'<script src="{fname}"></script>','<script>'+js+'</script>')
(out/'index.html').write_text(html)
for f in ['README.md','LICENSES.md','TESTLER.md']:
 if (src/f).exists():shutil.copy2(src/f,out/f)
if not packaged:shutil.copy2(here/'pack-full.py',out/'paketle.py')
print(f'{len(sources)} JS files and {len(asset)} WebP images: {len(html.encode())} bytes in standalone HTML')
