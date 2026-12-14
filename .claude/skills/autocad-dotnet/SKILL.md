---
name: autocad-dotnet
description: Programa plugins y automatizaciones de AutoCAD en C#/.NET, con la AutoCAD .NET API y la librería AutoCAD Code Pack (namespace Dreambuild.AutoCAD), y en AutoLISP para tareas pequeñas o para AutoCAD LT. Úsalo para crear comandos de AutoCAD, generar geometría, manejar capas, bloques, atributos y tablas, medir superficies, hacer cuadros de superficies o mediciones automáticas, procesar DWG por lotes, o configurar, compilar y depurar un proyecto de plugin con NETLOAD.
---

# Automatizar AutoCAD (C#/.NET y AutoLISP)

## 1. Elegir la herramienta

| Situación | Herramienta |
|---|---|
| Tarea pequeña, rutina de dibujo, o **AutoCAD LT** (que solo admite AutoLISP desde la versión 2024) | **AutoLISP** |
| Comandos complejos, interfaz gráfica, lógica de negocio, procesar muchos datos, cálculos | **C# + .NET API** (requiere AutoCAD completo, no LT) |
| C# con menos código repetitivo (transacciones, selección, dibujo) | **C# + AutoCAD Code Pack** |
| Procesar DWG sin abrir AutoCAD, en un servidor | Autodesk Platform Services (Design Automation) u otras librerías DWG; está fuera de este skill |

Pregunta siempre la **versión de AutoCAD**, porque determina el framework:

| AutoCAD | Framework .NET | Paquete NuGet `AutoCAD.NET` |
|---|---|---|
| 2019–2020 (R23) | .NET Framework 4.7 | 23.x |
| 2021–2024 (R24) | .NET Framework 4.8 | 24.x |
| 2025 en adelante (R25) | .NET 8 (`net8.0-windows`) | 25.x |

## 2. AutoCAD Code Pack

Es la librería del repositorio `luanshixia/AutoCADCodePack`, con licencia MIT. Hereda el namespace `Dreambuild.AutoCAD`. Envuelve la API en funciones estáticas tipo comando de AutoCAD, con extensiones al estilo de LINQ.

- **Objetivo original**: AutoCAD 2019 (R23) y .NET Framework 4.7.1. Incluye proyectos `.R18` (AutoCAD 2010–2012) y `.R19` (2013–2014).
- **AutoCAD 2021–2024**: lo más probable es que funcione cambiando el paquete NuGet a 24.x y el framework a 4.8. **No está verificado**: compila y prueba.
- **AutoCAD 2025 o posterior**: habría que portar el proyecto a formato SDK (`net8.0-windows` con `<UseWPF>true</UseWPF>`). **No está verificado**.
- Solo compila en Windows, con Visual Studio, porque incluye ventanas WPF (XAML).

La referencia de funciones está en `codepack-api.md`. **Usa solo funciones que aparezcan ahí o en el código fuente de la librería; no inventes firmas.**

### Montaje del proyecto
1. Crea una "Biblioteca de clases (.NET Framework)" en Visual Studio con el framework que corresponda.
2. Añade el paquete NuGet `AutoCAD.NET` de la versión de tu AutoCAD. En las referencias de AutoCAD, pon **Copy Local = False**.
3. Para añadir el Code Pack, hay dos opciones:
   - añadir `AutoCADCommands.csproj` a tu solución y referenciarlo como proyecto (recomendado, porque permite depurar);
   - o referenciar el `AutoCADCommands.dll` compilado con **Copy Local = True**, para que quede junto a tu DLL.
4. Para depurar, ve a Propiedades → Depurar → Iniciar programa externo y elige `C:\Program Files\Autodesk\AutoCAD 20XX\acad.exe`.
5. En AutoCAD, ejecuta `NETLOAD` y elige tu DLL. Una DLL cargada **no se puede descargar**: para recargarla hay que reiniciar AutoCAD.
6. Para que se cargue automáticamente, crea un bundle en `%APPDATA%\Autodesk\ApplicationPlugins\MiPlugin.bundle\` con un `PackageContents.xml`.

## 3. Reglas al escribir código
- **Comprueba siempre si el usuario cancela**. En el Code Pack:
  - `Interaction.GetPoint` devuelve un punto nulo; compruébalo con `.IsNull()`.
  - `GetValue`, `GetDistance` y `GetAngle` devuelven `double.NaN`.
  - `GetEntity` devuelve `ObjectId.Null`.
  - `GetSelection` devuelve un array vacío.
  - `GetString` devuelve `null`.
- **Unidades**: en arquitectura en España el dibujo suele estar en **mm**, así que hay que convertir de mm² a m² con `× 1e-6`. Confírmalo con la variable `INSUNITS` o preguntando.
- **Transacciones**:
  - con el Code Pack, para **modificar** usa `QOpenForWrite` / `QForEach`;
  - para **leer**, usa `QOpenForRead` / `QSelect`;
  - con la API directa, usa siempre `using (var tr = db.TransactionManager.StartTransaction()) { …; tr.Commit(); }`.
- Desde una ventana no modal (paleta), bloquea el documento con `using (doc.LockDocument()) { … }`.
- Escribe los mensajes al usuario en español y empieza los prompts con `\n`.
- Usa nombres de capa del esquema del proyecto (ver el skill `arquitectura-edificios`: `A-RECINTO`, `A-RECINTO-TXT`…).
- Si no has podido compilar el código, dilo y propón cómo probarlo: un DWG de prueba pequeño y los pasos a seguir.

## 4. Patrón con la API directa (sin Code Pack)
```csharp
using Autodesk.AutoCAD.ApplicationServices;
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.Geometry;
using Autodesk.AutoCAD.Runtime;

public class Comandos
{
    [CommandMethod("LINEAPRUEBA")]
    public static void LineaPrueba()
    {
        var doc = Application.DocumentManager.MdiActiveDocument;
        var db = doc.Database;
        using (var tr = db.TransactionManager.StartTransaction())
        {
            var ms = (BlockTableRecord)tr.GetObject(
                SymbolUtilityServices.GetBlockModelSpaceId(db), OpenMode.ForWrite);
            var linea = new Line(new Point3d(0, 0, 0), new Point3d(1000, 0, 0));
            ms.AppendEntity(linea);
            tr.AddNewlyCreatedDBObject(linea, true);
            tr.Commit();
        }
    }
}
```

## 5. Ejemplo con Code Pack: cuadro de superficies útiles
Requisitos del dibujo: cada recinto es una polilínea **cerrada** en `A-RECINTO` y su nombre es un texto (TEXT) en `A-RECINTO-TXT` situado dentro. El dibujo está en mm.

```csharp
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.Runtime;
using Dreambuild.AutoCAD;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

public class Superficies
{
    const string CapaRecinto = "A-RECINTO";
    const string CapaTexto = "A-RECINTO-TXT";
    const double Mm2AM2 = 1e-6;
    static readonly CultureInfo Es = CultureInfo.GetCultureInfo("es-ES");

    [CommandMethod("CUADROSUP")]
    public static void CuadroSuperficies()
    {
        // 1. Recintos: polilíneas cerradas en la capa de recintos
        var recintos = QuickSelection
            .SelectAll(
                new TypedValue((int)DxfCode.Start, "LWPOLYLINE"),
                new TypedValue((int)DxfCode.LayerName, CapaRecinto))
            .QOpenForRead<Polyline>()
            .Where(p => p.Closed)
            .ToList();

        if (recintos.Count == 0)
        {
            Interaction.WriteLine("No hay polilíneas cerradas en la capa {0}.", CapaRecinto);
            return;
        }

        // 2. Nombres de recinto
        var textos = QuickSelection
            .SelectAll(
                new TypedValue((int)DxfCode.Start, "TEXT"),
                new TypedValue((int)DxfCode.LayerName, CapaTexto))
            .QOpenForRead<DBText>()
            .ToList();

        // 3. Emparejar cada recinto con el texto que cae dentro
        //    (IsPointIn usa los vértices: válido para recintos de lados rectos)
        var filas = recintos
            .Select((p, i) =>
            {
                var t = textos.FirstOrDefault(x => p.IsPointIn(x.Position));
                return new { Nombre = t?.TextString ?? $"Recinto {i + 1}", Sup = p.Area * Mm2AM2 };
            })
            .OrderBy(f => f.Nombre)
            .ToList();

        // 4. Tabla de AutoCAD
        var contenido = new List<List<string>> { new List<string> { "Recinto", "Sup. útil (m²)" } };
        contenido.AddRange(filas.Select(f => new List<string> { f.Nombre, f.Sup.ToString("0.00", Es) }));
        contenido.Add(new List<string> { "TOTAL", filas.Sum(f => f.Sup).ToString("0.00", Es) });

        var punto = Interaction.GetPoint("\nPunto de inserción del cuadro");
        if (punto.IsNull()) return;

        // Alto de fila 500, ancho de columna 3000, texto 250 (en mm de modelo; ajusta a la escala)
        Draw.Table(punto, "CUADRO DE SUPERFICIES ÚTILES", contenido, 500, 3000, 250, "Standard");
        Interaction.WriteLine("{0} recintos, total {1} m².", filas.Count, filas.Sum(f => f.Sup).ToString("0.00", Es));
    }
}
```
*Este ejemplo no se ha compilado: compílalo y pruébalo en un DWG pequeño antes de usarlo en un proyecto real.*

## 5b. Ejemplo: mediciones por capa a CSV (para presupuestos)
Exporta, por capa, la longitud total de las curvas (m), la superficie de las polilíneas cerradas (m²) y el número de bloques por nombre. El CSV, con separador `;` y coma decimal, sirve para preparar las partidas del skill `presupuestos-obra`.

```csharp
using Autodesk.AutoCAD.DatabaseServices;
using Autodesk.AutoCAD.Runtime;
using Dreambuild.AutoCAD;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;

public class Mediciones
{
    static readonly CultureInfo Es = CultureInfo.GetCultureInfo("es-ES");

    [CommandMethod("MEDCAPAS")]
    public static void MedicionesPorCapa()
    {
        var db = HostApplicationServices.WorkingDatabase;
        var ids = QuickSelection.SelectAll();              // todo el espacio actual
        var lineas = new List<string> { "capa;concepto;cantidad;ud" };

        using (var tr = db.TransactionManager.StartTransaction())
        {
            var ents = ids.Select(id => (Entity)tr.GetObject(id, OpenMode.ForRead)).ToList();
            foreach (var g in ents.GroupBy(e => e.Layer).OrderBy(g => g.Key))
            {
                double longitudMm = g.OfType<Curve>()
                    .Where(c => !(c is Xline) && !(c is Ray))
                    .Sum(c => c.GetDistanceAtParameter(c.EndParam) - c.GetDistanceAtParameter(c.StartParam));
                double areaMm2 = g.OfType<Polyline>().Where(p => p.Closed).Sum(p => p.Area);

                if (longitudMm > 0) lineas.Add($"{g.Key};longitud;{(longitudMm / 1000).ToString("0.00", Es)};m");
                if (areaMm2 > 0) lineas.Add($"{g.Key};superficie;{(areaMm2 / 1e6).ToString("0.00", Es)};m2");
                foreach (var b in g.OfType<BlockReference>().GroupBy(b => NombreBloque(b, tr)).OrderBy(b => b.Key))
                    lineas.Add($"{g.Key};bloque {b.Key};{b.Count()};ud");
            }
            tr.Commit();
        }

        var ruta = Path.Combine(Path.GetDirectoryName(db.Filename) ?? "",
            Path.GetFileNameWithoutExtension(db.Filename) + "_mediciones.csv");
        File.WriteAllLines(ruta, lineas, new UTF8Encoding(true));   // con BOM para Excel
        Interaction.WriteLine("\nMediciones guardadas en {0}", ruta);
    }

    // Nombre real del bloque, también para bloques dinámicos (que usan nombres anónimos *U…)
    static string NombreBloque(BlockReference b, Transaction tr)
    {
        var id = b.IsDynamicBlock ? b.DynamicBlockTableRecord : b.BlockTableRecord;
        return ((BlockTableRecord)tr.GetObject(id, OpenMode.ForRead)).Name;
    }
}
```

**Supuestos**:
- el dibujo está en **mm**;
- se mide solo el **espacio actual** (los objetos dentro de bloques no se desglosan);
- las polilíneas cerradas cuentan a la vez en longitud y en superficie;
- **guarda el DWG** antes de ejecutarlo, porque el CSV se escribe junto al archivo.

*No compilado: pruébalo antes en un DWG pequeño.*

## 6. Ejemplo en AutoLISP: etiquetar la superficie de los recintos
```lisp
(vl-load-com)
(defun c:ETIQSUP (/ ss i obj minp maxp pt sup)
  ;; Polilíneas cerradas (bit 1 del código 70) en la capa A-RECINTO
  (if (setq ss (ssget '((0 . "LWPOLYLINE") (8 . "A-RECINTO") (-4 . "&") (70 . 1))))
    (progn
      (setq i 0)
      (repeat (sslength ss)
        (setq obj (vlax-ename->vla-object (ssname ss i)))
        (vla-GetBoundingBox obj 'minp 'maxp)
        (setq minp (vlax-safearray->list minp)
              maxp (vlax-safearray->list maxp)
              pt   (mapcar '(lambda (a b) (/ (+ a b) 2.0)) minp maxp)
              sup  (/ (vla-get-Area obj) 1e6))            ; mm² -> m²
        (entmake (list '(0 . "TEXT") '(8 . "A-RECINTO-TXT")
                       (cons 10 pt) '(40 . 200.0)
                       (cons 1 (strcat (rtos sup 2 2) " m\\U+00B2"))))
        (setq i (1+ i)))
      (princ (strcat "\n" (itoa i) " recintos etiquetados.")))
    (princ "\nNo se seleccionó ningún recinto."))
  (princ))
```
Para cargarlo, usa `APPLOAD` o arrastra el `.lsp` sobre AutoCAD; después ejecuta `ETIQSUP`. El texto se coloca en el centro de la caja envolvente, que en recintos en forma de L puede caer fuera: revísalo. *No se ha probado.*

## 7. Ideas de automatización útiles en arquitectura
- Cuadros de superficies por planta y vivienda, con exportación a CSV o Excel.
- Comprobar las superficies mínimas por recinto según la normativa de habitabilidad aplicable.
- Numerar puertas y ventanas y generar el cuadro de carpinterías a partir de los atributos de los bloques.
- Medir longitudes de muros y tabiques por capa para las mediciones del presupuesto.
- Limpiar dibujos: polilíneas de longitud cero, vértices duplicados y capas vacías. El Code Pack ya trae los comandos `PolyClean*`.
- Insertar en lote las etiquetas de recinto con nombre y superficie.
