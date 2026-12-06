"""Build the authored Flutter client in a temporary Android project.

Requires Flutter on PATH. Does not generate/store production signing keys.
"""
import argparse
import pathlib
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

root = pathlib.Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('--test-only', action='store_true')
parser.add_argument('--api-base-url', default='')
args = parser.parse_args()
if args.api_base_url and not args.api_base_url.startswith('https://'):
    parser.error('The API origin must use HTTPS')
if not shutil.which('flutter'):
    raise SystemExit('Install Flutter stable and Android SDK, then rerun python3 mobile/build.py')
with tempfile.TemporaryDirectory(prefix='sedimentos-flutter-') as directory:
    project = pathlib.Path(directory) / 'gestion_sedimentos'
    def run(command):
        print('Ejecutando: ' + ' '.join(command), flush=True)
        subprocess.run(command, cwd=project, check=True, timeout=180 if command[:2] == ['flutter', 'test'] else 1200)
    subprocess.run(['flutter', 'create', '--platforms=android', '--org', 'co.edu.unal.sedimentos',
                    '--project-name', 'gestion_sedimentos', '--no-pub', str(project)], check=True)
    # Replace generated example source/tests; all authored files live in mobile/.
    for name in ['lib', 'test', 'assets']:
        shutil.rmtree(project / name, ignore_errors=True)
        shutil.copytree(root / name, project / name)
    # The same licensed fonts as the web, converted losslessly for Flutter.
    from fontTools.ttLib import TTFont
    font_root = root.parent / 'public/fonts'
    destination_fonts = project / 'assets/fonts'
    destination_fonts.mkdir(exist_ok=True)
    for source in font_root.glob('*.woff2'):
        font = TTFont(source)
        font.flavor = None
        font.save(destination_fonts / source.with_suffix('.ttf').name)
    shutil.copyfile(font_root / 'LICENSE.txt', destination_fonts / 'LICENSE.txt')
    shutil.copyfile(root / 'pubspec.yaml', project / 'pubspec.yaml')
    if (root / 'pubspec.lock').exists():
        shutil.copyfile(root / 'pubspec.lock', project / 'pubspec.lock')
    shutil.copyfile(root / 'android/MainActivity.kt', project / 'android/app/src/main/kotlin/co/edu/unal/sedimentos/gestion_sedimentos/MainActivity.kt')
    manifest = project / 'android/app/src/main/AndroidManifest.xml'
    android = 'http://schemas.android.com/apk/res/android'
    ET.register_namespace('android', android)
    tree = ET.parse(manifest)
    ET.SubElement(tree.getroot(), 'uses-permission', {f'{{{android}}}name': 'android.permission.INTERNET'})
    tree.find('application').set(f'{{{android}}}label', 'Gestión de sedimentos')
    tree.write(manifest, encoding='utf-8', xml_declaration=True)
    run(['flutter', 'pub', 'get'])
    run(['flutter', 'analyze', '--no-fatal-infos'])
    run(['flutter', 'test', 'test/data_test.dart', 'test/api_test.dart', '--timeout', '60s', '--reporter', 'expanded'])
    run(['flutter', 'test', 'test/widget_test.dart', '--dart-define=CAPTURE_UI=true', '--timeout', '60s', '--reporter', 'expanded'])
    if not args.test_only:
        # Optimize the trial APK for current ARM64 phones. The generated template
        # uses the Android debug signing key; production signing is a separate step.
        gradle = (project / 'android/app/build.gradle.kts').read_text()
        if 'signingConfigs.getByName("debug")' not in gradle:
            raise SystemExit('Review the generated Android signing configuration before building the trial APK')
        command = ['flutter', 'build', 'apk', '--release', '--target-platform', 'android-arm64']
        if args.api_base_url:
            command.append('--dart-define=API_BASE_URL=' + args.api_base_url)
        run(command)
        destination = root / 'build/gestion-sedimentos-demo.apk'
        destination.parent.mkdir(exist_ok=True)
        shutil.copyfile(project / 'build/app/outputs/flutter-apk/app-release.apk', destination)
        print('APK_OUTPUT=' + str(destination))
    if (project / 'build/review').exists():
        shutil.copytree(project / 'build/review', root / 'build/review', dirs_exist_ok=True)
    lock = project / 'pubspec.lock'
    if lock.exists():
        (root / 'build').mkdir(exist_ok=True)
        shutil.copyfile(lock, root / 'build/pubspec.lock')
