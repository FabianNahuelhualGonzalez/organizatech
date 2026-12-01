# Panel financiero Coach — propuesta visual para QA

Estado: implementación técnica preparada; revisión visual del dueño pendiente antes de commit.

## Alcance visible

Pantalla: inicio del portal Coach, tarjeta financiera y detalle del mes en «Tus asesorías mes a mes».

- **Card:** se modifica la tarjeta financiera actual; no se agrega otra Card.
- **Button:** el botón existente «Gestionar tarifas» pasa a «Ver alumnos»; sigue abriendo la lista de alumnos activos.
- **Section:** ninguna nueva; se agrega una fila de información dentro de la tarjeta actual.
- **Modal y Drawer:** ninguno.
- **Textos y datos:** «Ingreso de este mes» pasa a «COBRADO ESTE MES» (sólo pagos confirmados manualmente en ese mes). «En riesgo este mes» pasa a «POR COBRAR» (períodos registrados de vínculos actuales sin pago confirmado). El antiguo monto principal pasa a «PERÍODOS INICIADOS» (suma de períodos iniciados este mes). Se agrega «PRÓXIMAS RENOVACIONES» (importe estimado de los últimos períodos vigentes que terminan en los próximos 30 días). El detalle mensual dice «Períodos iniciados en el mes» en vez de «Ingreso estimado del mes».
- **Sin cambios:** alertas, alumnado, controles comerciales, registro de pagos, gráfico de alumnos, historial y notificaciones.

## Wireframe textual para revisión

Una tarjeta financiera, en este orden de arriba abajo:

| Ubicación | Contenido |
| --- | --- |
| Cabecera | **COBRADO ESTE MES** · botón **Ver alumnos** |
| Importe principal | **$[pagos confirmados] CLP** · «Pagos que confirmaste manualmente este mes.» |
| Segunda fila, izquierda | **POR COBRAR** · **$[impagos registrados] CLP** · «[n] períodos registrados sin pago confirmado» |
| Segunda fila, derecha | **PERÍODOS INICIADOS** · **$[períodos de este mes] CLP** · «[n] este mes; no equivale a cobros» |
| Fila inferior, ancho completo | **PRÓXIMAS RENOVACIONES** · **$[proyección] CLP** · «[n] posibles renovaciones en los próximos 30 días» |

Si la función nueva aún no está en QA, los cálculos nuevos indican «Sin información», sin inventar importes. Los períodos sin pago y las renovaciones previstas pueden referirse al mismo alumno, pero representan conceptos distintos y no deben sumarse entre sí. Las renovaciones no crean deudas ni cargos.

## Despliegue y revisión

Aplicar primero la migración de la función `read_own_coach_commercial_overview_v2`; la función antigua conserva su respuesta para la versión actualmente desplegada. Después publicar la web y realizar QA manual en `qa.organizatech.cl`. Pendientes: prueba SQL con PostgreSQL disponible, capturas Before/After en el mismo viewport, revisión móvil del dueño y aprobación visual final.
