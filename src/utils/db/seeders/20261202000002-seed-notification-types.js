'use strict';

/**
 * Seed del catálogo de tipos de notificación.
 *
 * - Ids fijos 1..6, en el orden de notificationTypeCodes (default_values.js).
 * - Sintaxis de plantilla: {placeholder}. Si no hay valor se deja vacío.
 * - WhatsApp: negrita con UN asterisco (*texto*), emojis permitidos.
 * - SMS: sin tildes ni emojis; meta <= 160 caracteres ya armado.
 * - Datos de pago solo con {paymentPhone} / {paymentHolder} (salen de variables
 *   de entorno): nunca poner teléfonos ni nombres reales aquí.
 * - Si la tabla ya tiene datos, no hace nada (igual que seed-payment-providers).
 *
 * Ejecutar:   npm run seed
 * Revertir:   npm run seed:undo
 */

const TABLE = 'notification_types';

const paymentBlock = [
  '💳 *DATOS PARA REALIZAR TUS PAGOS*',
  '',
  '- *Plin:* {paymentPhone}',
  '- *Titular:* {paymentHolder}',
  '- *Referencia:* Tesorero – Punto Norte',
];

const receiptLine =
  '📩 Después de realizar cada pago, envíanos tu comprobante por este medio para registrar tu abono y mantener actualizado tu estado de cuenta.';

const thanks = ['*¡Gracias por confiar en Punto Norte!* 🤝', 'Trabajamos para crecer juntos.'];

const wa = (lines) => lines.join('\n');

// Placeholders: name, amount, duration, percentage, quotaAmount, schedule, installments, firstDate
const loanCreatedWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  'Te compartimos el calendario de pagos correspondiente a tu préstamo de *{duration}, con una tasa acordada del {percentage}%*.',
  '',
  '📅 *CALENDARIO DE PAGOS*',
  '',
  '💰 *Monto por cuota:* S/ {quotaAmount}',
  '',
  '{schedule}',
  '',
  ...paymentBlock,
  '',
  '⚠️ *¡RECUERDA! LA PUNTUALIDAD TIENE BENEFICIOS*',
  '',
  'Cumplir con tus pagos en las fechas establecidas te permite mantener un buen historial como cliente y acceder a los beneficios que ofrece Punto Norte. Los retrasos podrían ocasionar la pérdida de determinados beneficios y afectar tu acceso a futuras oportunidades de crédito, según las condiciones acordadas.',
  '',
  receiptLine,
  '',
  ...thanks,
]);

// Placeholders: name, amount, duration, percentage, quotaAmount, schedule, installments, firstDate
const loanRenewedWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  'Tu préstamo fue renovado con éxito. Estas son las nuevas condiciones: *S/ {amount}* a *{duration}*, con una tasa acordada del *{percentage}%*.',
  '',
  '📅 *NUEVO CALENDARIO DE PAGOS*',
  '',
  '💰 *Monto por cuota:* S/ {quotaAmount}',
  '',
  '{schedule}',
  '',
  ...paymentBlock,
  '',
  '⚠️ *¡RECUERDA! LA PUNTUALIDAD TIENE BENEFICIOS*',
  '',
  'Pagar en las fechas establecidas te permite mantener tu buen historial y acceder a los beneficios de Punto Norte.',
  '',
  receiptLine,
  '',
  ...thanks,
]);

// Placeholders: name, amount, date
const quotaPaidWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  '✅ *PAGO REGISTRADO*',
  '',
  'Recibimos tu pago de *S/ {amount}* correspondiente a la cuota del *{date}*. ¡Muchas gracias por tu puntualidad!',
  '',
  'Mantener tus pagos al día te permite conservar los beneficios que ofrece Punto Norte.',
  '',
  ...thanks,
]);

// Placeholders: name, amount, date
const quotaDueTomorrowWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  '🔔 *TU CUOTA VENCE MAÑANA*',
  '',
  'Te recordamos que mañana, *{date}*, vence tu cuota de *S/ {amount}*.',
  '',
  ...paymentBlock,
  '',
  receiptLine,
  '',
  ...thanks,
]);

// Placeholders: name, amount, date
const quotaDueTodayWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  '📅 *TU CUOTA VENCE HOY*',
  '',
  'Te recordamos que hoy, *{date}*, vence tu cuota de *S/ {amount}*.',
  '',
  ...paymentBlock,
  '',
  receiptLine,
  '',
  ...thanks,
]);

// Placeholders: name, amount, date, days
const quotaOverdueWhatsapp = wa([
  '¡Hola, {name}! 😊',
  '',
  'Te saluda *Financiera Punto Norte*.',
  '',
  '⚠️ *CUOTA VENCIDA*',
  '',
  'Tu cuota de *S/ {amount}*, con vencimiento el *{date}*, se encuentra vencida.',
  '',
  '*Días de atraso: {days}*',
  '',
  'Te invitamos a regularizar tu pago lo antes posible para no perder los beneficios que ofrece Punto Norte ni afectar tu acceso a futuros créditos, según las condiciones acordadas.',
  '',
  ...paymentBlock,
  '',
  receiptLine,
  '',
  ...thanks,
]);

const types = [
  {
    id: 1,
    code: 'LOAN_CREATED',
    name: 'Préstamo creado',
    template_whatsapp: loanCreatedWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: tu prestamo fue registrado. {installments} cuotas de S/{quotaAmount}, 1ra el {firstDate}. Paga por Plin {paymentPhone}.',
  },
  {
    id: 2,
    code: 'LOAN_RENEWED',
    name: 'Préstamo renovado',
    template_whatsapp: loanRenewedWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: tu prestamo fue renovado. {installments} cuotas de S/{quotaAmount}, 1ra el {firstDate}. Paga por Plin {paymentPhone}.',
  },
  {
    id: 3,
    code: 'QUOTA_PAID',
    name: 'Cuota pagada',
    template_whatsapp: quotaPaidWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: recibimos tu pago de S/{amount} de la cuota del {date}. Gracias por tu puntualidad.',
  },
  {
    id: 4,
    code: 'QUOTA_DUE_TOMORROW',
    name: 'Cuota vence mañana',
    template_whatsapp: quotaDueTomorrowWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: manana {date} vence tu cuota de S/{amount}. Paga por Plin {paymentPhone}.',
  },
  {
    id: 5,
    code: 'QUOTA_DUE_TODAY',
    name: 'Cuota vence hoy',
    template_whatsapp: quotaDueTodayWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: hoy {date} vence tu cuota de S/{amount}. Paga por Plin {paymentPhone}.',
  },
  {
    id: 6,
    code: 'QUOTA_OVERDUE',
    name: 'Cuota vencida',
    template_whatsapp: quotaOverdueWhatsapp,
    template_sms:
      'Hola {name}, Punto Norte: cuota de S/{amount} del {date} vencida. Dias de atraso: {days}. Paga por Plin {paymentPhone}.',
  },
];

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  types,

  async up(queryInterface) {
    // Solo se ejecuta si la tabla está vacía; si ya tiene datos, no hace nada.
    const [{ total }] = await queryInterface.sequelize.query(
      `SELECT COUNT(*)::int AS total FROM ${TABLE}`,
      { type: queryInterface.sequelize.QueryTypes.SELECT },
    );
    if (total > 0) return;

    const now = new Date();
    await queryInterface.bulkInsert(TABLE, types.map(t => ({
      ...t,
      created_at: now,
      updated_at: now,
    })));

    // Al insertar ids a mano, la secuencia de Postgres no avanza.
    await queryInterface.sequelize.query(
      `SELECT setval(pg_get_serial_sequence('${TABLE}', 'id'), ${types.length})`,
    );
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete(TABLE, {
      id: { [Sequelize.Op.in]: types.map(t => t.id) },
    });
  },
};
