# Dips de Doña Conchy · Android 1.0.0

Aplicación local para tomar pedidos, calcular producción por sabor, preparar entregas y registrar cobros. El APK usa WebView con los recursos incluidos, sin solicitar permiso de Internet. El teléfono abre los enlaces externos, el selector de archivos, la impresión y el servicio de dictado.

## Primer inicio

1. En **Inventario → Existencias**, registra el material y los ingredientes disponibles. El inventario y las ventas empiezan en cero.
2. Revisa los costos de referencia, el recetario y las tarifas en **Finanzas**. Los importes sugeridos se pueden ajustar. Cada pedido nuevo guarda los importes calculados al registrarlo. Al editar cantidades, zona o fecha, se vuelven a calcular.
3. En **Hoy**, elige la fecha de entrega y toca **Nuevo pedido**. Para importar texto, pega un mensaje de WhatsApp y revisa las cantidades antes de confirmar. La captura desde foto permite consultar la imagen y transcribir el pedido.
4. En **Más → Seguridad, PIN y Respaldos**, exporta el JSON completo con regularidad. Para migrar del HTML, exporta desde el navegador y dispositivo originales e importa en el APK. Confirma la vista previa solo si quieres reemplazar la base local. El CSV agrega pedidos y omite coincidencias de cliente, teléfono, fecha, hora y productos. La importación CSV no descuenta existencias.

Los datos de cada instalación quedan en el dispositivo. Desinstalar o borrar los datos de la app elimina la base local. Los PIN limitan la interfaz. El JSON contiene los datos y PIN en texto legible, así que debe guardarse en privado. El dictado depende del servicio de voz instalado y puede requerir conexión. Los cálculos de costos, pronósticos y fechas de etiquetas son orientativos.

## Compilación

Se requieren Python 3.9+, JDK 17, Android SDK Platform 35 y Build Tools 35.0.0. El proyecto usa aapt2, javac, D8, zipalign y apksigner. Para usar Eclipse Compiler en lugar de javac se puede definir ECJ con la ruta a su JAR.

```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export KEYSTORE="$PWD/local/dips.p12"
read -rs -p "Contraseña de firma " STOREPASS
export STOREPASS
python3 build.py
unset STOREPASS
```

Usa un PKCS12 de una sola clave con la misma contraseña para clave y almacén. Para actualizar en el mismo dispositivo conserva la firma, el identificador de aplicación y aumenta versionCode en AndroidManifest.xml. El resultado firmado se guarda en build/.

El archivo opcional local/config.json proporciona phone (diez dígitos), facebook (identificador numérico en texto), recipes (listas por sabor) e ingredients (inventario inicial por ingrediente). Sin este archivo el recetario empieza vacío y los enlaces comerciales requieren configuración. El APK personalizado incluye dichos valores, por lo que se recomienda distribuirlo solo a las personas autorizadas.

## Pruebas

```bash
python3 build.py --web
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/smoke.py
```

La variable CHROME permite usar un ejecutable de Chromium ya instalado. La prueba usa datos ficticios y simula la comunicación con Android. Incluye comprobaciones de importes, movimientos de existencias, edición, reversión, respaldos, captura, cobro, espera, navegación, perfiles y QR. Para validar en dispositivo, prueba también crear y abrir un respaldo, imprimir, dictar y abrir enlaces de WhatsApp y Maps.

El generador QR local es qrcode-generator 2.0.4. Consulta web/QR-LICENSE.txt.
