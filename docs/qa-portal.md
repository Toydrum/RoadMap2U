# Revisión visual de QA en pruebas

Abre una de las rutas indicadas con el único parámetro `?qa=send`, sin fragmentos. Pulsa **Solicitar cambio**, elige un elemento o señala un punto y confirma para abrir el formulario privado de ZooLanding QA. El portal comprueba el acceso antes de aceptar el reporte. La sesión de la aplicación sigue siendo independiente.

El catálogo local en `src/app/qa/pages.json` define los alias permitidos. Cada elemento lleva su atributo `data-qa-target`. El enlace contiene el proyecto, la página, el elemento, la anchura y, al señalar, las coordenadas relativas y dimensiones del punto de referencia. Los datos del usuario y del formulario permanecen en la aplicación. El visor se retira al navegar.

Para actualizar la integración, revisa juntos los dos archivos de `src/app/qa/vendor/qa` con el [SDK de ZooLanding QA](https://github.com/LynxPardelle/zoolanding-qa/tree/testing/sdk) y comprueba que el catálogo corresponde a los alias registrados en el portal. La prueba de navegador usa datos ficticios e intercepta todas las solicitudes.

En la etapa TEST de [RoadMap2U](https://test.roadmap2u.com/?qa=send) están disponibles `/` y `/settings`. En ajustes, el enlace de asistencia también abre el formulario del portal en este modo. En las demás situaciones conserva Google Forms. Las rutas de cuentas, árboles y visitas quedan fuera de esta revisión.

Para ensayar localmente ejecuta los siguientes comandos en orden. La compilación `ci-qa-portal` solo sirve para pruebas locales con proveedor simulado. Nunca se publica.

```sh
npm run build
npm run build -- --configuration production,ci-qa-portal --output-path dist/qa-portal
node tools/qa-portal-probe.mjs
node tools/qa-portal-probe.mjs --webkit
```
