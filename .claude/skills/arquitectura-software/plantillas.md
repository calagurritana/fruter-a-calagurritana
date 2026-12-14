# Plantillas de arquitectura de software

## Matriz de decisión

| Criterio | Peso | Opción A | Opción B | Opción C |
|---|---|---|---|---|
| Cumple requisitos "Debe" | 3 | | | |
| Atributo de calidad prioritario #1 | 3 | | | |
| Simplicidad / mantenimiento | 2 | | | |
| Coste (desarrollo + operación) | 2 | | | |
| Riesgo técnico | 2 | | | |
| Experiencia del equipo | 1 | | | |
| **Total ponderado** | | | | |

Escala de 1 (malo) a 5 (excelente). Después de la tabla: **Recomendación**, **por qué** y **qué sacrificamos**.

## ADR (Architecture Decision Record)

```markdown
# ADR NNNN: <título corto en imperativo, p. ej. "Usar PostgreSQL como base de datos principal">

- Estado: propuesto | aceptado | sustituido por ADR XXXX
- Fecha: AAAA-MM-DD

## Contexto
Qué problema o fuerza obliga a decidir. Requisitos y restricciones relevantes.

## Opciones consideradas
1. Opción A — ventajas / inconvenientes
2. Opción B — ventajas / inconvenientes

## Decisión
Qué se elige, en una o dos frases.

## Consecuencias
- Positivas: …
- Negativas / costes: …
- Qué tendría que pasar para revisar esta decisión: …
```

## Escenario de atributo de calidad

| Campo | Ejemplo |
|---|---|
| Fuente | Usuario en el móvil |
| Estímulo | Busca un proyecto por nombre |
| Entorno | Operación normal, 200 usuarios simultáneos |
| Respuesta | Lista de resultados |
| Medida | p95 < 500 ms |

## Documento de diseño (esqueleto)

```markdown
# Diseño: <nombre del sistema>

## 1. Resumen
Problema, solución propuesta y recomendación en 5 líneas.

## 2. Contexto y requisitos
- Usuarios y casos de uso
- Requisitos funcionales (Debe / Debería / Podría)
- Atributos de calidad (escenarios medibles)
- Restricciones

## 3. Alternativas
Matriz de decisión + recomendación.

## 4. Diseño
- Contexto (C4-1)
- Contenedores (C4-2)
- Modelo de datos
- API / contratos
- Flujos críticos
- Aspectos transversales

## 5. Riesgos
| Riesgo | Prob. | Impacto | Mitigación |

## 6. Plan por fases
Fase 0 (spike) … Fase n, con criterios de aceptación.

## 7. Decisiones abiertas
Lo que aún hay que decidir, quién y cuándo.
```
