---
name: arquitectura-software
description: Diseña la arquitectura de software de sistemas, apps, webs, APIs y automatizaciones complejas. Cubre requisitos y atributos de calidad medibles, alternativas con sus compromisos y una recomendación, diagramas C4, de secuencia y entidad-relación en Mermaid, modelo de datos, contratos de API, seguridad, despliegue, riesgos, plan por fases y registros de decisión (ADR). Úsalo cuando el usuario pida diseñar, planificar, reestructurar o evaluar un sistema o elegir tecnologías, y antes de construir algo con varias piezas que se comunican entre sí.
---

# Arquitectura de software

Ajusta la profundidad al tamaño del problema:
- **Pequeño** (un script o una página): elige el enfoque en 3–5 líneas y construye.
- **Mediano** (una app con backend y datos): documento de diseño corto, con un diagrama de contenedores y el modelo de datos.
- **Grande** (varios sistemas, usuarios o integraciones): el proceso completo, con ADRs.

Si hay un repositorio, **léelo primero**: estructura, dependencias, convenciones, pruebas y despliegue. El diseño tiene que encajar con lo que existe.

## Proceso

### 1. Contexto y requisitos
- **Problema y usuarios**: quién lo usa y para qué. Escribe 3–7 casos de uso principales.
- **Requisitos funcionales**: lo que el sistema hace. Usa una lista priorizada en Debe, Debería y Podría.
- **Atributos de calidad**: prioriza los 3 más importantes y escribe cada uno como escenario medible:
  > "Con 200 usuarios simultáneos, la búsqueda responde en menos de 500 ms en el p95."
  Estos son los más habituales: rendimiento, disponibilidad, seguridad, mantenibilidad, coste, facilidad de despliegue, privacidad (RGPD) y uso sin conexión.
- **Restricciones**: presupuesto, plazo, tamaño y experiencia del equipo, hosting, stack obligatorio, licencias, plataforma (por ejemplo, Windows si hay AutoCAD de por medio).

### 2. Alternativas
Plantea 2–3 opciones de arquitectura y compáralas con una tabla de criterios ponderados (ver `plantillas.md`). Recomienda una y explica lo que se gana y lo que se pierde.

Heurísticas por defecto (rómpelas solo con motivo):
- **Monolito modular** antes que microservicios. Se separa en servicios cuando hay equipos, escalado o ciclos de despliegue realmente distintos.
- **Base de datos relacional** (PostgreSQL o SQLite) mientras los datos no pidan otra cosa.
- **Servicios gestionados** (auth, almacenamiento, colas) antes que construirlos.
- **Síncrono y simple** antes que colas y eventos. Se introducen cuando hay trabajos lentos, picos o desacoplamiento real.
- **Estático o renderizado en servidor** antes que una SPA pesada si el contenido es mayoritariamente de lectura.
- Para una tecnología nueva, el criterio que pesa es **la que el equipo ya domina**, no la que está de moda.

### 3. Diseño
Entrega solo lo que aporte:

**a) Contexto (C4 nivel 1)**: el sistema, sus usuarios y los sistemas externos.
```mermaid
flowchart LR
  U[Usuario] -->|usa| S[Sistema]
  S -->|envía correos| E[(Proveedor de email)]
  S -->|lee/escribe| DB[(Base de datos)]
```

**b) Contenedores (C4 nivel 2)**: las apps, servicios, bases de datos y colas, con la tecnología y el protocolo de cada uno.
```mermaid
flowchart TB
  subgraph Sistema
    W[Web - Next.js] -->|HTTPS/JSON| A[API - Node/Express]
    A -->|SQL| P[(PostgreSQL)]
    A -->|jobs| Q[[Cola]]
    Q --> Wk[Worker]
  end
```

**c) Componentes (C4 nivel 3)**: solo para el contenedor más complejo.

**d) Modelo de datos**: entidades, relaciones, claves e índices relevantes.
```mermaid
erDiagram
  PROYECTO ||--o{ PLANO : contiene
  PLANO ||--o{ RECINTO : define
  RECINTO { string nombre  float sup_util  string uso }
```

**e) Contratos de API**: endpoints o funciones públicas con su entrada, salida y errores. Para una API REST, usa una tabla con método, ruta, cuerpo, respuesta y códigos de error.

**f) Flujos críticos**: un `sequenceDiagram` para cada flujo importante o difícil, como el login, un pago o la importación de un DWG.

**g) Aspectos transversales**: dedica una línea a cada uno y profundiza solo si es relevante.
- Autenticación y autorización (quién puede hacer qué).
- Validación de entradas y manejo de errores.
- Logs, métricas y alertas.
- Configuración y secretos (nunca en el código ni en el repositorio).
- Copias de seguridad y recuperación.
- Despliegue, entornos y CI/CD.
- Pruebas: qué se prueba con tests unitarios, de integración y de extremo a extremo.

### 4. Riesgos y seguridad
- Tabla de riesgos con probabilidad, impacto y mitigación.
- Puntos únicos de fallo y qué pasa cuando fallan.
- Seguridad básica (OWASP): inyección, control de acceso, exposición de datos, dependencias vulnerables, secretos.

### 5. Plan por fases
- **Fase 0**: un prototipo de la parte más incierta (spike).
- **Fases 1…n**: cada una entrega una funcionalidad usable con sus criterios de aceptación.
- Indica qué se puede posponer sin bloquear nada.

### 6. Decisiones (ADR)
Cada decisión que cueste deshacer (lenguaje, base de datos, hosting, estructura de módulos) se registra en un ADR corto. La plantilla está en `plantillas.md`. En un repositorio se guardan en `docs/adr/NNNN-titulo.md`.

## Formato de entrega

Documento de diseño con estas secciones: 1. Resumen y recomendación, 2. Contexto y requisitos, 3. Alternativas, 4. Diseño (diagramas), 5. Riesgos, 6. Plan por fases, 7. Decisiones abiertas. Si el usuario solo quiere una respuesta rápida, da la sección 1 y ofrece el resto.

## Revisión

Antes de dar el diseño por terminado, comprueba que:
- cada requisito "Debe" tiene un sitio claro en el diseño,
- cada escenario de calidad tiene una táctica que lo cubre,
- no hay componentes sin un motivo,
- el plan empieza por lo más arriesgado.

En Claude Code puedes delegar la revisión en el subagente `revisor-arquitectura`.
