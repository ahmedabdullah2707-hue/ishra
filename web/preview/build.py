"""يبني موقع التجربة: python3 web/preview/build.py <مجلد التصدير> <الناتج>"""
import json,os,re,shutil,subprocess,sys,datetime,pathlib
src,out=map(pathlib.Path,sys.argv[1:3]);here=pathlib.Path(__file__).parent
shutil.rmtree(out,ignore_errors=True);(out/'js').mkdir(parents=True);(out/'a').mkdir()
ren={}
for f in sorted((src/'_expo/static/js/web').glob('*.js')):
    ren['/_expo/static/js/web/'+f.name]='js/'+(re.sub(r'\W','',f.name.rsplit('-',1)[0]) or 'x')+'.js'
for f in sorted((src/'assets').rglob('*')):
    if not f.is_file():continue
    p='/'+str(f.relative_to(src))
    if f.suffix=='.m4a':
        n='a/'+f.name.split('.')[0]+'.mp3';subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-b:a','128k',out/n],check=True)
    elif 'expo-router' in p or re.search('100Thin|200Extra|900Black',p):continue  # ما تنطلب بالتجربة
    else:
        n='a/'+f.name.split('.')[0]+f.suffix;shutil.copy(f,out/n)
    ren[p]=n
for k,v in list(ren.items()):
    if not k.startswith('/_expo'):continue
    s=(src/k[1:]).read_text('utf8')
    for a,b in ren.items():s=s.replace('"'+a+'"','"'+b+'"').replace("'"+a+"'","'"+b+"'")
    if '/entry-' in k:
        s=re.sub(r'window\.location(?!\s*=[^=])','window.__loc',s).replace('window.history','window.__hist')
        entry=v
    (out/v).write_text(s,'utf8')
data=(here/'data.json').read_text('utf8')
(out/'mock.js').write_text((here/'mock.js').read_text('utf8').replace('__DATA__',data),'utf8')
h=(src/'index.html').read_text('utf8')
h=re.sub(r'<link rel="(manifest|apple-touch-icon|icon|shortcut icon)"[^>]*>','',h)
tags=re.findall(r'<script src="(/_expo[^"]*)"[^>]*></script>',h)
h=re.sub(r'<script src="/_expo[^>]*></script>','',h)
h=h.replace('<title>AUMI Card</title>','<title>AUMI Card تجربة الحركة</title>\n    <meta name="claude:search" content="تطبيق AUMI Card لبطاقات الولاء، نسخة تجربة للحركات الجديدة ببيانات وهمية" />')
h=h.replace('</head>','  <script src="mock.js"></script>\n  </head>')
h=h.replace('</body>',(here/'panel.html').read_text('utf8')+''.join(f'<script src="{ren[t]}" defer></script>\n' for t in tags)+'</body>')
(out/'index.html').write_text(h,'utf8')
print(entry,sum(f.stat().st_size for f in out.rglob('*') if f.is_file())//1024,'KB',len(list(out.rglob('*.*'))))
