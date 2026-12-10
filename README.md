# Total de Deseados

Plugin de [Millennium](https://steambrew.app/) que muestra cuánto costaría comprar toda tu lista de deseados de Steam, en dólares y en pesos argentinos con impuestos.

En la página de tu lista de deseados aparece un panel con:

- **Juegos y DLCs**: total en USD y en pesos, cuántos están en oferta y cuánto ahorrás.
- **Resto de la lista**: lo que no es juego ni DLC (por ejemplo hardware), aparte y con sus nombres.
- **Total de toda la lista**: la suma de todo.

Cada monto en pesos se muestra con IVA y, más chico, sumando Ingresos Brutos. Los artículos sin precio en tu región (gratis, sin lanzar o que no se venden en Argentina) quedan fuera del total y se informan aparte.

## Cómo calcula

```
pesos     = USD × dólar oficial × (1 + IVA%)
con IIBB  = USD × dólar oficial × (1 + IVA% + IIBB%)
```

- La lista se lee de tu sesión en la tienda de Steam y los precios, de la tienda argentina (`cc=ar`).
- El tipo de cada artículo (juego, DLC, hardware) se consulta una vez y se guarda localmente.
- La cotización es el dólar oficial vendedor de [dolarapi.com](https://dolarapi.com).
- El banco convierte con su propia cotización al cierre del resumen, así que el total es una estimación.

## Ajustes

En Millennium → Plugins → Total de Deseados:

- **IVA (%)**: 21 por defecto.
- **Ingresos Brutos (%)**: 2 por defecto. Con 0 se oculta el renglón.
- **Cotización manual**: con 0 usa el dólar oficial automático.

## Compilar desde el código

```bash
bun install
bun run build
```

## Plugin relacionado

[Steam en Pesos](https://github.com/maurocartagironi/plugin-millennium-steam-pesos) muestra el precio en pesos debajo de cada precio de la tienda. Los dos plugins funcionan juntos o por separado.

## Desarrollo con IA

Este plugin se desarrolló con la ayuda de Claude (Anthropic).

## Licencia

[MIT](LICENSE)
