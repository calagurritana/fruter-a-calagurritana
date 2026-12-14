# AutoCAD Code Pack: referencia de la API

Extraída del código fuente de `luanshixia/AutoCADCodePack` (rama master, 2019). Namespace: `Dreambuild.AutoCAD` (`using Dreambuild.AutoCAD;`). Los ejemplos completos están en `AutoCADCommands/Test.cs` del repositorio.

## Draw: dibuja y añade al espacio actual (devuelve `ObjectId`)
| Firma | Notas |
|---|---|
| `Point(Point3d position)` | |
| `Line(Point3d p1, Point3d p2)` / `Line(params Point3d[] points)` | La versión con varios puntos devuelve `ObjectId[]` |
| `Arc3P(Point3d p1, Point3d p2, Point3d p3)` | Arco por 3 puntos |
| `ArcSCA(Point3d start, Point3d center, double angle)` | Inicio, centro y ángulo |
| `Pline(params Point3d[] points)` / `Pline(IEnumerable<Point3d> points, double globalWidth = 0)` | Polilínea |
| `Rectang(Point3d p1, Point3d p2)` | |
| `Polygon(int n, Point3d center, Point3d end)` | |
| `Circle(Point3d center, double radius)` (+ por 2 y 3 puntos) | |
| `Ellipse(Point3d center, Point3d endX, double radiusY)` | |
| `SplineFit(Point3d[] points)` / `SplineCV(Point3d[] points, bool closed = false)` | |
| `Hatch(ObjectId[] loopIds, string hatchName = "SOLID", double scale = 1, double angle = 0, bool associative = false)` | También `Hatch(IEnumerable<Point3d> points, …)` y `Hatch(string hatchName, Point3d seed)` |
| `Boundary(Point3d seed, BoundaryType type)` | Contorno a partir de un punto interior |
| `Region(ObjectId curveId)` | |
| `Text(string text, double height, Point3d position, double rotation = 0, bool centerAligned = false, string textStyle = …)` | |
| `MText(string text, double height, Point3d position, double rotation = 0, bool centerAligned = false, double width = 0)` | |
| `Wipeout(params Point3d[] points)` / `Wipeout(ObjectId entityId)` | |
| `Insert(string blockName, Point3d position, double rotation = 0, double scale = 1)` | Inserta un bloque |
| `Block(IEnumerable<ObjectId> entityIds, string blockName, Point3d basePoint, bool overwrite = true)` | Crea la definición de bloque |
| `BlockInDwg(string blockName, string sourceDwg)` | Importa un bloque de otro DWG |
| `Table(Point3d position, string title, List<List<string>> contents, double rowHeight, double columnWidth, double textHeight, string textStyle = …)` | Tabla de AutoCAD |
| `Dimlin(Point3d start, Point3d end, Point3d dim)` | Cota lineal |
| `entity.AddToCurrentSpace()` / `entities.AddToCurrentSpace()` / `entity.AddToModelSpace()` | Añade entidades creadas en memoria |

## NoDraw: crea entidades en memoria, sin añadirlas al dibujo
Mismas firmas que `Draw` (`Line`, `Arc3P`, `Circle`, `Pline`, `Rectang`, `Text`, `MText`, `Point`…), pero devuelve la entidad (`Line`, `Polyline`, `DBText`…). Después se añaden con `.AddToCurrentSpace()`.

## Modify: edición (extensiones sobre `ObjectId`)
| Firma |
|---|
| `id.Move(Vector3d displacement)` |
| `id.Copy(IEnumerable<Vector3d> displacements)` → `ObjectId[]` |
| `id.Rotate(Point3d center, double angle, Vector3d? axis = null)` |
| `id.Scale(Point3d basePoint, double scale)` |
| `curveId.Offset(double distance, Point3d side)` → `ObjectId` |
| `id.Mirror(Line axis, bool copy = true)` |
| `curveId.Break(Point3d p1, Point3d p2)` / `curveId.Break(Point3d position)` |
| `id.Explode()` → `ObjectId[]` |
| `id.Erase()` |
| `ids.Group(string name = "*", bool selectable = true)` / `Modify.Ungroup(ids)` |
| `id.Draworder(DraworderOperation op)` |
| `Modify.TextStyle(string fontFamily, double textHeight, double italicAngle = 0, double xScale = 1, …)` |
| `id.SetLayer(string layer)` / `id.SetLinetype(string linetype, double scale = 1)` / `id.SetTextStyle(string name)` / `dimId.SetDimstyle(string name)` |

## QuickSelection: consultas estilo LINQ sobre `IEnumerable<ObjectId>`
| Firma | Notas |
|---|---|
| `QuickSelection.SelectAll(string dxfType)` | p. ej. `"LWPOLYLINE"`, `"TEXT"`, `"INSERT"` |
| `QuickSelection.SelectAll(params TypedValue[] filter)` | Filtros DXF: `DxfCode.Start` (0 = tipo), `DxfCode.LayerName` (8 = capa) |
| `ids.QWhere(Func<Entity,bool>)` / `ids.QPick(Func<Entity,bool>)` | Filtrar o elegir uno |
| `ids.QSelect(Func<Entity,TResult>)` | Proyectar datos |
| `ids.QOpenForRead<T>()` → `T[]` / `id.QOpenForRead<T>()` | Lectura |
| `ids.QOpenForWrite<T>(Action<T[]>)` / `id.QOpenForWrite<T>(Action<T>)` | Escritura dentro de una transacción |
| `ids.QForEach<T>(Action<T>)` | Escritura, uno a uno |
| `ids.QCount(filter)`, `QMin`, `QMax`, `QMinEntity`, `QMaxEntity` | Agregados |

## Interaction: interacción con el usuario
| Firma | Si el usuario cancela, devuelve |
|---|---|
| `Write` / `WriteLine(string message, params object[] args)` | — |
| `GetString(string message[, string default])` | `null` |
| `GetKeywords(string message, string[] keywords, int defaultIndex = 0)` | |
| `GetValue(string message, double? default = null)` | `double.NaN` |
| `GetDistance(string message)` / `GetAngle(string message)` | `double.NaN` |
| `GetPoint(string message)` | punto nulo, comprobable con `.IsNull()` |
| `GetLineEndPoint(string message, Point3d start)` / `GetCorner(…)` / `GetExtents(…)` | |
| `GetEntity(string message[, Type allowedType])` | `ObjectId.Null` |
| `GetSelection(string message[, string allowedType])` | array vacío |
| `GetWindowSelection(p1, p2)` / `GetCrossingSelection(p1, p2)` | |
| `GetPickSet()` / `SetPickSet(ObjectId[] ids)` | Selección previa |
| `SetCurrentLayer(string layer)` | |
| `TaskDialog(string instruction, string yes, string no, …)` → `bool` | Diálogo de sí o no |
| `HighlightObjects`, `ZoomObjects`, `ZoomExtents`, `ZoomHighlightView` | |
| `InsertEntity(Entity, string message)` | Insertar con arrastre |
| `StartDrag(string message, Func<PromptPointResult, Drawable>)` | Jig sencillo |
| `OpenFileDialogBySystem`, `SaveFileDialogBySystem`, `FolderDialog`, `ColorDialog` | |

## DbHelper: base de datos del DWG
| Firma | Notas |
|---|---|
| `GetLayerId(string name)` | La crea si no existe |
| `GetAllLayerIds()` / `GetAllLayerNames()` / `EnsureLayerOn(string)` | |
| `GetBlockId(string name)` / `GetAllBlockNames()` | |
| `GetLinetypeId`, `GetTextStyleId(string name, bool createIfNotFound = false)`, `GetDimstyleId` | |
| `blockRef.GetBlockAttributes()` → `Dictionary<string,string>` / `GetBlockAttribute(tag)` | Atributos de bloque |
| `DefineBlockAttribute(blockName, tag, value, prompt, position, style)` | |
| `entity.SetCode(string)` / `GetCode()` | Etiqueta en XData |
| `id.SetData(dict, key, value)` / `GetData(dict, key)` | Datos en el diccionario de la entidad |
| `id.AddTag(tag)` / `HasTag(tag)` / `RemoveTag(tag)` | |
| `SetFirstXData` / `GetFirstXData(appName)` | |

## Algorithms: utilidades geométricas (extensiones)
| Firma | Notas |
|---|---|
| `ids.GetExtents()` / `extents.GetCenter()` / `extents.IsPointIn(Point3d)` | |
| `poly.IsPointIn(Point3d p)` | Punto dentro de una polilínea (usa los vértices; ignora los arcos) |
| `poly.Centroid()` | Centroide |
| `point.IsNull()` | Para comprobar si se canceló `GetPoint` |
| `PolyClean_RemoveDuplicatedVertex(poly)`, `PolyClean_ReducePoints(poly, epsilon)` | Limpieza de polilíneas |

## Gui: ventanas WPF sencillas
| Firma |
|---|
| `Gui.GetOption(string tip, params string[] options)` → `int` |
| `Gui.GetChoice(string tip, params string[] choices)` → `string` |
| `Gui.GetChoices(string tip, params string[] choices)` → `string[]` |
| `Gui.InputBox(string tip, string default = "")` |
| `Gui.MultiInputs(string title, Dictionary<string,string> entries)` |
| `Gui.TextReport(string title, string content, double width, double height, bool modal = false)` |
| `Gui.PropertyPalette(object obj)` |

## Layouts: presentaciones
`Layouts.SetViewport(viewportId, width, height, center, lookAt, viewHeight)`, `Layouts.SetConfiguration(layoutId, device, media)`, y conversión de coordenadas entre modelo y presentación con `GetModelCoord` y `GetLayoutCoord`.
