import type { Material, Producto } from '../motor/tipos';

/** Productos ficticios: las empresas, los valores y los proveedores son inventados. */
export interface Ejemplo {
  id: string;
  titulo: string;
  producto: Producto;
  materiales: Omit<Material, 'id'>[];
}

export const EJEMPLOS: Ejemplo[] = [
  {
    id: 'silla',
    titulo: 'Silla de oficina',
    producto: {
      nombre: 'Silla de oficina giratoria',
      descripcion: 'Ensamblada en Guadalajara con mecanismo y base importados.',
      fraccion: '9401.30',
      moneda: 'USD',
      valorTransaccion: 145,
      costoNeto: 128,
    },
    materiales: [
      { descripcion: 'Mecanismo y base de cinco brazos (partes de asiento)', fraccion: '9401.90', valor: 34, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Espuma de poliuretano moldeada', fraccion: '3921.13', valor: 12, pais: 'US', estado: 'originario' },
      { descripcion: 'Tela de malla de poliéster', fraccion: '5407.61', valor: 9, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Ruedas giratorias', fraccion: '8302.20', valor: 4, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Pistón de gas (cilindro importado, armado en Monterrey)', fraccion: '8412.31', valor: 7, pais: 'MX', estado: 'no_originario', valorRegional: 3 },
      { descripcion: 'Tornillería', fraccion: '7318.15', valor: 1.5, pais: 'MX', estado: 'desconocido' },
    ],
  },
  {
    id: 'mesa',
    titulo: 'Mesa de comedor',
    producto: {
      nombre: 'Mesa de comedor de roble para seis',
      descripcion: 'Fabricada en Durango con madera de Estados Unidos.',
      fraccion: '9403.60',
      moneda: 'USD',
      valorTransaccion: 420,
    },
    materiales: [
      { descripcion: 'Madera aserrada de roble', fraccion: '4407.91', valor: 110, pais: 'US', estado: 'originario' },
      { descripcion: 'Tablero de partículas', fraccion: '4410.11', valor: 35, pais: 'MX', estado: 'originario' },
      { descripcion: 'Cubierta de vidrio templado', fraccion: '7007.19', valor: 30, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Herrajes y bisagras para mueble (partes de muebles)', fraccion: '9403.90', valor: 18, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Barniz de poliuretano', fraccion: '3208.10', valor: 9, pais: 'OTRO', estado: 'no_originario' },
    ],
  },
  {
    id: 'playera',
    titulo: 'Playera de algodón',
    producto: {
      nombre: 'Playera de cuello redondo, 100 % algodón',
      descripcion: 'Cortada y cosida en Puebla con tela tejida en México.',
      fraccion: '6109.10',
      moneda: 'USD',
      valorTransaccion: 6.4,
      cortadaYCosida: true,
      pesoComponente: 0.18,
    },
    materiales: [
      { descripcion: 'Tela de punto de algodón (jersey)', fraccion: '6006.22', valor: 2.1, pais: 'MX', estado: 'originario', peso: 0.17, papel: 'componente' },
      { descripcion: 'Tejido de cuello (rib) con elastano', fraccion: '6002.40', valor: 0.2, pais: 'MX', estado: 'originario', peso: 0.01, papel: 'componente' },
      { descripcion: 'Hilo de coser de algodón', fraccion: '5204.11', valor: 0.06, pais: 'US', estado: 'originario', papel: 'hilo_coser' },
      { descripcion: 'Etiqueta tejida de talla', fraccion: '5807.10', valor: 0.05, pais: 'OTRO', estado: 'no_originario', papel: 'otro' },
      { descripcion: 'Bolsa de venta', fraccion: '3923.21', valor: 0.04, pais: 'OTRO', estado: 'no_originario', papel: 'otro', empaqueVenta: true },
    ],
  },
  {
    id: 'sudadera',
    titulo: 'Sudadera con capucha',
    producto: {
      nombre: 'Sudadera con capucha de felpa',
      descripcion: 'Cosida en Coahuila con tela de felpa importada de Asia.',
      fraccion: '6110.20',
      moneda: 'USD',
      valorTransaccion: 14,
      cortadaYCosida: true,
      pesoComponente: 0.45,
    },
    materiales: [
      { descripcion: 'Tela de felpa de algodón', fraccion: '6001.21', valor: 4.8, pais: 'OTRO', estado: 'no_originario', peso: 0.42, papel: 'componente' },
      { descripcion: 'Tejido de puños y pretina', fraccion: '6002.40', valor: 0.35, pais: 'US', estado: 'originario', peso: 0.03, papel: 'componente' },
      { descripcion: 'Hilo de coser de poliéster', fraccion: '5401.10', valor: 0.08, pais: 'MX', estado: 'originario', papel: 'hilo_coser' },
      { descripcion: 'Cordón de la capucha', fraccion: '5609.00', valor: 0.12, pais: 'OTRO', estado: 'no_originario', papel: 'otro' },
      { descripcion: 'Ojillos metálicos', fraccion: '8308.10', valor: 0.05, pais: 'OTRO', estado: 'no_originario', papel: 'otro' },
    ],
  },
  {
    id: 'cable',
    titulo: 'Cable de alimentación',
    producto: {
      nombre: 'Cable de alimentación de 1.8 m con clavija',
      descripcion: 'Extruido y armado en Ciudad Juárez con alambre de cobre de Chile.',
      fraccion: '8544.42',
      moneda: 'USD',
      valorTransaccion: 6.2,
      costoNeto: 5.6,
    },
    materiales: [
      { descripcion: 'Alambre de cobre refinado', fraccion: '7408.11', valor: 2.1, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Compuesto de PVC para el forro', fraccion: '3904.21', valor: 0.9, pais: 'US', estado: 'originario' },
      { descripcion: 'Clavija moldeada', fraccion: '8536.69', valor: 0.6, pais: 'OTRO', estado: 'no_originario' },
    ],
  },
  {
    id: 'tostador',
    titulo: 'Tostador eléctrico',
    producto: {
      nombre: 'Tostador eléctrico de dos rebanadas',
      descripcion: 'Ensamblado en Querétaro con resistencias y carcasa importadas.',
      fraccion: '8516.72',
      moneda: 'USD',
      valorTransaccion: 28,
      costoNeto: 24,
    },
    materiales: [
      { descripcion: 'Resistencias calefactoras', fraccion: '8516.80', valor: 3.2, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Carcasa de acero (partes de tostador)', fraccion: '8516.90', valor: 4.1, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Termostato', fraccion: '9032.10', valor: 2.4, pais: 'OTRO', estado: 'no_originario' },
      { descripcion: 'Cable de alimentación', fraccion: '8544.42', valor: 1.6, pais: 'MX', estado: 'originario' },
      { descripcion: 'Caja impresa', fraccion: '4819.10', valor: 0.8, pais: 'MX', estado: 'originario', empaqueVenta: true },
    ],
  },
];
