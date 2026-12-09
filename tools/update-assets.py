from pathlib import Path
import json,hashlib
p=Path('index.html');s=p.read_text();a=s.index('{',s.index('<script type="importmap">'));b=s.index('</script>',a)
imports={}
for f in sorted(Path('src').rglob('*.js')):
 if f.name in ['print.js']: continue
 url='./'+str(f)
 imports[url]=url+'?v='+hashlib.sha256(f.read_bytes()).hexdigest()[:10]
s=s[:a]+json.dumps({'imports':imports},indent=2)+'\n'+s[b:]
import re
s=re.sub(r'interface.css[^"]*"', 'interface.css?v='+hashlib.sha256(Path('interface.css').read_bytes()).hexdigest()[:10]+'"',s)
p.write_text(s)
