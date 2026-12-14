---
name: problemas-complejos
description: Método para resolver y crear cosas complejas paso a paso. Sirve para proyectos grandes, problemas ambiguos, tareas con muchas piezas o decisiones con varias alternativas, ya sean de software, de arquitectura de edificios, de AutoCAD o de negocio. Descompone el problema, aclara supuestos, compara alternativas con una matriz de decisión, planifica por fases con criterios de aceptación y verifica cada resultado. Úsalo cuando el usuario pida "algo complejo", un plan, una estrategia o la resolución de un problema difícil, o cuando una tarea no se pueda hacer bien de una sola vez.
---

# Resolver problemas complejos

Objetivo: convertir un problema grande y difuso en pasos pequeños, verificables y con decisiones justificadas.

## 1. Encuadre (siempre)

Escribe al principio, en pocas líneas:

- **Objetivo**: una frase con el resultado final que se espera. Ejemplo: "Un comando de AutoCAD que genere el cuadro de superficies útiles por vivienda".
- **Criterio de éxito**: cómo sabremos que está bien. Tiene que ser medible o comprobable.
- **Restricciones**: plazo, presupuesto, herramientas, normativa, versión de software, conocimientos del usuario.
- **Supuestos**: lo que das por hecho sin confirmar. Márcalos para revisarlos.
- **Fuera de alcance**: lo que no se va a hacer.

Si falta información **que cambiaría la solución**, haz como máximo 3–4 preguntas concretas, con opciones cuando sea posible. Si la información no cambia la solución, asume un valor razonable, dilo y sigue.

## 2. Descomposición

Divide el problema en subproblemas hasta que cada uno:
- se pueda resolver o construir en una sesión corta, y
- tenga una forma clara de comprobar que funciona.

Usa un árbol simple:

```
Objetivo
├── Subproblema A
│   ├── A1 (comprobación: …)
│   └── A2 (comprobación: …)
└── Subproblema B
    └── B1 (comprobación: …)
```

Identifica las **dependencias** (qué tiene que estar antes) y el **camino crítico** (la cadena más larga o más arriesgada). Ataca primero lo más incierto: un prototipo pequeño de la parte arriesgada vale más que un plan perfecto.

## 3. Alternativas y decisión

Cuando haya más de una forma razonable de hacerlo, compara 2–3 opciones, no más:

| Criterio (peso) | Opción A | Opción B | Opción C |
|---|---|---|---|
| Cumple requisitos (×3) | | | |
| Simplicidad / mantenimiento (×2) | | | |
| Coste / tiempo (×2) | | | |
| Riesgo (×2) | | | |
| Encaje con lo que ya existe (×1) | | | |
| **Total** | | | |

Puntúa del 1 al 5 y multiplica por el peso. Da una **recomendación** con la razón principal y lo que se sacrifica al elegirla. No presentes alternativas sin recomendar una.

## 4. Plan por fases

Cada fase debe:
- entregar algo **utilizable o comprobable** (no "fase de análisis" sin resultado),
- tener **criterios de aceptación** explícitos,
- poder detenerse ahí sin dejar el trabajo roto.

Plantilla:

```
Fase 1 — <nombre> (resultado: …)
  Tareas: …
  Aceptación: …
  Riesgos: …
Fase 2 — …
```

## 5. Ejecución con verificación

- Haz un paso cada vez y **verifica** antes de seguir. Según el caso: compilar, ejecutar pruebas, medir en el plano, comprobar contra la norma o revisar con un ejemplo real.
- Si algo falla, busca la causa raíz: reproduce el fallo, aísla la parte que falla, plantea una hipótesis, haz una prueba que la confirme o la descarte, y entonces corrige. No acumules parches.
- Si descubres que un supuesto era falso, vuelve al encuadre y ajusta el plan. Dilo.

## 6. Riesgos

Mantén una tabla corta:

| Riesgo | Prob. | Impacto | Mitigación | Señal de alerta |
|---|---|---|---|---|

Piensa en concreto qué puede salir mal: datos de entrada sucios, versiones incompatibles, normativa que cambia, casos límite, rendimiento con archivos grandes, errores humanos.

## 7. Cierre

Termina siempre con:
- **Hecho**: lo que funciona y cómo se ha comprobado.
- **Pendiente**: lo que falta, por orden de prioridad.
- **Decisiones tomadas**: con su porqué, en una línea cada una.
- **Riesgos abiertos**.

## Antipatrones a evitar

- Empezar a construir sin criterio de éxito.
- Diseñar para requisitos imaginarios ("por si acaso escala a millones").
- Dar 5 alternativas sin recomendar ninguna.
- Planes con fases que no entregan nada comprobable.
- Ocultar incertidumbre: si algo no está verificado, se dice.
