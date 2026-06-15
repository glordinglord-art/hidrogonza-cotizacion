import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PlantillasService } from '../plantillas/plantillas.service';
import { PlantillaConfig } from '../plantillas/plantilla.config';

/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */

// pdfmake 0.3 exporta una instancia singleton (CommonJS).
const pdfMake = require('pdfmake');

// Fuentes estandar (Helvetica) — sin embeber archivos.
pdfMake.addFonts({
  Helvetica: {
    normal: 'Helvetica',
    bold: 'Helvetica-Bold',
    italics: 'Helvetica-Oblique',
    bolditalics: 'Helvetica-BoldOblique',
  },
});
// Politicas de acceso (silencian warnings + seguridad). El logo se embebe
// como base64 nosotros mismos, asi que no se necesita acceso a URLs.
// Solo se permiten los nombres de las fuentes estandar PDF (no archivos locales).
const STANDARD_FONTS = new Set([
  'Helvetica',
  'Helvetica-Bold',
  'Helvetica-Oblique',
  'Helvetica-BoldOblique',
  'Courier',
  'Courier-Bold',
  'Courier-Oblique',
  'Courier-BoldOblique',
  'Times-Roman',
  'Times-Bold',
  'Times-Italic',
  'Times-BoldItalic',
  'Symbol',
  'ZapfDingbats',
]);
pdfMake.setUrlAccessPolicy(() => false);
pdfMake.setLocalAccessPolicy((path: string) => STANDARD_FONTS.has(path));

@Injectable()
export class PdfService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly plantillas: PlantillasService,
  ) {}

  async generarCotizacion(
    cotizacionId: string,
  ): Promise<{ buffer: Buffer; numero: string }> {
    const cot = await this.prisma.cotizacion.findUnique({
      where: { id: cotizacionId },
      include: {
        cliente: true,
        items: { orderBy: { orden: 'asc' } },
      },
    });
    if (!cot) throw new NotFoundException('Cotizacion no encontrada');

    const empresa = await this.getEmpresa();
    const config = await this.plantillas.configFor(cot.plantillaId);
    const logo = await this.resolverLogo(config);

    const moneda = empresa.moneda || 'COP';
    const money = (v: Prisma.Decimal | number | string) =>
      new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: moneda,
        maximumFractionDigits: 0,
      }).format(Number(v));
    const num = (v: Prisma.Decimal | number | string) => Number(v);

    const showDesc = config.mostrarColumnaDescuento;
    const showIva = config.mostrarColumnaIva;

    // Encabezado de tabla de items
    const headRow: any[] = [
      { text: '#', style: 'th' },
      { text: 'Descripción', style: 'th' },
      { text: 'Cant.', style: 'th', alignment: 'right' },
      { text: 'V. Unit.', style: 'th', alignment: 'right' },
    ];
    if (showDesc) headRow.push({ text: 'Desc.', style: 'th', alignment: 'right' });
    if (showIva) headRow.push({ text: 'IVA', style: 'th', alignment: 'right' });
    headRow.push({ text: 'Subtotal', style: 'th', alignment: 'right' });

    const bodyRows = cot.items.map((it, i) => {
      const row: any[] = [
        { text: String(i + 1), style: 'td' },
        {
          stack: [
            { text: it.nombre, style: 'tdBold' },
            { text: `${it.codigo} · ${it.unidad}`, style: 'tdMuted' },
          ],
        },
        { text: String(num(it.cantidad)), style: 'td', alignment: 'right' },
        { text: money(it.precioUnitario), style: 'td', alignment: 'right' },
      ];
      if (showDesc)
        row.push({
          text: `${num(it.descuentoPct)}%`,
          style: 'td',
          alignment: 'right',
        });
      if (showIva)
        row.push({
          text: `${num(it.ivaPct)}%`,
          style: 'td',
          alignment: 'right',
        });
      row.push({ text: money(it.subtotal), style: 'tdBold', alignment: 'right' });
      return row;
    });

    const widths: any[] = ['auto', '*', 'auto', 'auto'];
    if (showDesc) widths.push('auto');
    if (showIva) widths.push('auto');
    widths.push('auto');

    const empresaLines = [
      empresa.nit ? `NIT: ${empresa.nit}` : null,
      empresa.direccion,
      [empresa.ciudad, empresa.telefono].filter(Boolean).join(' · ') || null,
      empresa.email,
    ].filter(Boolean) as string[];

    const clienteLines = [
      cot.cliente.nit ? `NIT: ${cot.cliente.nit}` : null,
      cot.cliente.contacto ? `Contacto: ${cot.cliente.contacto}` : null,
      [cot.cliente.telefono, cot.cliente.email].filter(Boolean).join(' · ') ||
        null,
      [cot.cliente.direccion, cot.cliente.ciudad].filter(Boolean).join(', ') ||
        null,
    ].filter(Boolean) as string[];

    const fecha = new Date(cot.fecha).toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });

    const docDefinition: any = {
      pageSize: 'A4',
      pageMargins: [40, 40, 40, 60],
      defaultStyle: { font: 'Helvetica', fontSize: 9, color: config.colorTexto },
      styles: {
        th: {
          bold: true,
          fontSize: 8,
          color: '#ffffff',
          margin: [0, 4, 0, 4],
        },
        td: { fontSize: 9, margin: [0, 3, 0, 3] },
        tdBold: { fontSize: 9, bold: true, margin: [0, 3, 0, 3] },
        tdMuted: { fontSize: 7.5, color: '#94a3b8' },
        empresaNombre: { fontSize: 16, bold: true, color: config.colorPrimario },
        docTitle: { fontSize: 20, bold: true, color: config.colorPrimario },
        label: { fontSize: 8, bold: true, color: '#94a3b8' },
      },
      content: [
        // --- Encabezado: emisor (izq) + titulo/numero (der) ---
        {
          columns: [
            {
              width: '*',
              stack: [
                ...(logo
                  ? [{ image: logo, fit: [150, 60], margin: [0, 0, 0, 6] }]
                  : [{ text: empresa.nombre, style: 'empresaNombre' }]),
                ...(logo
                  ? [{ text: empresa.nombre, bold: true, fontSize: 11 }]
                  : []),
                ...empresaLines.map((t) => ({
                  text: t,
                  fontSize: 8,
                  color: '#64748b',
                })),
              ],
            },
            {
              width: 'auto',
              alignment: 'right',
              stack: [
                { text: config.encabezado, style: 'docTitle' },
                { text: cot.numero, fontSize: 12, bold: true, margin: [0, 2, 0, 6] },
                { text: `Fecha: ${fecha}`, fontSize: 8, color: '#64748b' },
                {
                  text: `Validez: ${cot.validezDias} días`,
                  fontSize: 8,
                  color: '#64748b',
                },
              ],
            },
          ],
        },
        // Linea divisoria
        {
          canvas: [
            {
              type: 'line',
              x1: 0,
              y1: 0,
              x2: 515,
              y2: 0,
              lineWidth: 2,
              lineColor: config.colorPrimario,
            },
          ],
          margin: [0, 12, 0, 12],
        },
        // --- Cliente ---
        { text: 'CLIENTE', style: 'label' },
        { text: cot.cliente.empresa, fontSize: 12, bold: true, margin: [0, 1, 0, 2] },
        ...clienteLines.map((t) => ({ text: t, fontSize: 8, color: '#64748b' })),
        // --- Tabla items ---
        {
          margin: [0, 16, 0, 0],
          table: {
            headerRows: 1,
            widths,
            body: [headRow, ...bodyRows],
          },
          layout: {
            fillColor: (rowIndex: number) =>
              rowIndex === 0
                ? config.colorPrimario
                : rowIndex % 2 === 0
                  ? '#f6f8fb'
                  : null,
            hLineWidth: () => 0.5,
            vLineWidth: () => 0,
            hLineColor: () => '#e2e8f0',
            paddingLeft: () => 6,
            paddingRight: () => 6,
          },
        },
        // --- Totales ---
        {
          margin: [0, 14, 0, 0],
          columns: [
            { width: '*', text: '' },
            {
              width: 220,
              table: {
                widths: ['*', 'auto'],
                body: [
                  [
                    { text: 'Subtotal', alignment: 'right', color: '#64748b' },
                    { text: money(cot.subtotal), alignment: 'right' },
                  ],
                  [
                    { text: 'Descuentos', alignment: 'right', color: '#64748b' },
                    {
                      text: `− ${money(cot.descuentoTotal)}`,
                      alignment: 'right',
                      color: '#ef4444',
                    },
                  ],
                  [
                    { text: 'IVA', alignment: 'right', color: '#64748b' },
                    { text: money(cot.ivaTotal), alignment: 'right' },
                  ],
                  [
                    {
                      text: 'TOTAL',
                      alignment: 'right',
                      bold: true,
                      fontSize: 12,
                      color: config.colorPrimario,
                      margin: [0, 4, 0, 0],
                    },
                    {
                      text: money(cot.total),
                      alignment: 'right',
                      bold: true,
                      fontSize: 12,
                      color: config.colorPrimario,
                      margin: [0, 4, 0, 0],
                    },
                  ],
                ],
              },
              layout: 'noBorders',
            },
          ],
        },
        // --- Notas ---
        ...(cot.notas
          ? [
              { text: 'NOTAS', style: 'label', margin: [0, 18, 0, 2] },
              { text: cot.notas, fontSize: 8.5, color: '#475569' },
            ]
          : []),
        // --- Terminos ---
        ...(config.terminos
          ? [
              {
                text: config.terminos,
                fontSize: 7.5,
                color: '#94a3b8',
                margin: [0, 20, 0, 0],
                italics: true,
              },
            ]
          : []),
      ],
      footer: (currentPage: number, pageCount: number) => ({
        margin: [40, 10, 40, 0],
        columns: [
          {
            text: config.piePagina || empresa.nombre,
            fontSize: 7,
            color: '#94a3b8',
          },
          {
            text: `Página ${currentPage} de ${pageCount}`,
            alignment: 'right',
            fontSize: 7,
            color: '#94a3b8',
          },
        ],
      }),
    };

    const buffer: Buffer = await pdfMake.createPdf(docDefinition).getBuffer();

    // Audit (best-effort)
    await this.prisma.auditLog
      .create({
        data: { cotizacionId: cot.id, accion: 'GENERAR_PDF' },
      })
      .catch(() => undefined);

    return { buffer, numero: cot.numero };
  }

  private async getEmpresa() {
    const e = await this.prisma.empresaConfig.findFirst();
    if (e) return e;
    return this.prisma.empresaConfig.create({ data: { nombre: 'Mi Empresa' } });
  }

  // Devuelve dataURL base64 del logo (o null). Soporta dataURL directo o URL http.
  private async resolverLogo(config: PlantillaConfig): Promise<string | null> {
    if (!config.mostrarLogo || !config.logoUrl) return null;
    if (config.logoUrl.startsWith('data:')) return config.logoUrl;
    try {
      const res = await fetch(config.logoUrl);
      if (!res.ok) return null;
      const ct = res.headers.get('content-type') || 'image/png';
      const buf = Buffer.from(await res.arrayBuffer());
      return `data:${ct};base64,${buf.toString('base64')}`;
    } catch {
      return null;
    }
  }
}
