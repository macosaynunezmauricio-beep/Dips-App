"""Genera un APK firmado con Android Build Tools, sin descargas durante la compilación."""
import json, os, shutil, subprocess, sys, zipfile, re
from pathlib import Path
os.chdir(Path(__file__).parent)
sdk=Path(os.environ['ANDROID_HOME']).resolve()
bt=Path(os.environ.get('BUILD_TOOLS',sdk/'build-tools/35.0.0')).resolve()
android=Path(os.environ.get('ANDROID_JAR',sdk/'platforms/android-35/android.jar')).resolve()
out=Path('build')
def run(*args):
    subprocess.run([str(x) for x in args], check=True)
def assets():
    dest=out/'assets'
    shutil.copytree('web', dest, dirs_exist_ok=True)
    config=Path('local/config.json')
    settings=json.loads(config.read_text()) if config.exists() else {}
    phone=settings.pop('phone','')
    fb=settings.pop('facebook','')
    if phone and not re.fullmatch('[0-9]{10}',phone): raise ValueError('WhatsApp debe tener 10 dígitos')
    if fb and not fb.isdigit(): raise ValueError('Facebook debe ser numérico')
    for name in ['index.html','app.js']:
        path=dest/name
        path.write_text(path.read_text().replace('__PHONE__',phone).replace('__DISPLAY__', f'{phone[:3]} {phone[3:6]} {phone[6:]}' if phone else 'sin configurar').replace('__FACEBOOK__',fb))
    (dest/'settings.js').write_text('window.shopSettings = '+json.dumps(settings,ensure_ascii=False)+';\n')
if out.exists(): shutil.rmtree(out)
assets()
if '--web' in sys.argv: sys.exit()
for d in ['classes','dex']: (out/d).mkdir()
run(bt/'aapt2','compile','--dir','res','-o',out/'res.zip')
run(bt/'aapt2','link','-I',android,'--manifest','AndroidManifest.xml','-A',out/'assets','-o',out/'base.apk',out/'res.zip')
compiler=['java','-jar',os.environ['ECJ']] if 'ECJ' in os.environ else ['javac']
run(*compiler,'-source','8','-target','8','-bootclasspath',android,'-classpath',bt/'core-lambda-stubs.jar','-encoding','UTF-8','-d',out/'classes',*Path('src').glob('*.java'))
run(bt/'d8','--min-api','26','--lib',android,'--output',out/'dex',*(out/'classes').rglob('*.class'))
with zipfile.ZipFile(out/'base.apk','a') as z:
    z.write(out/'dex/classes.dex','classes.dex',compress_type=zipfile.ZIP_DEFLATED)
run(bt/'zipalign','-f','4',out/'base.apk',out/'aligned.apk')
apk=out/'Dips-Dona-Conchy-1.0.0.apk'
run(bt/'apksigner','sign','--ks',os.environ['KEYSTORE'],'--ks-pass','env:STOREPASS','--out',apk,out/'aligned.apk')
run(bt/'apksigner','verify','--verbose','--print-certs',apk)
print(apk.resolve())
