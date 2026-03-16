/**
 * Utilidades para validación de RUT chileno
 */

/**
 * Calcula el dígito verificador de un RUT
 */
function calcularDigitoVerificador(rut) {
  const rutNumerico = rut.replace(/\D/g, '');
  let suma = 0;
  let multiplicador = 2;

  for (let i = rutNumerico.length - 1; i >= 0; i--) {
    suma += parseInt(rutNumerico[i]) * multiplicador;
    multiplicador = multiplicador === 7 ? 2 : multiplicador + 1;
  }

  const resto = suma % 11;
  const dv = 11 - resto;

  if (dv === 11) return '0';
  if (dv === 10) return 'K';
  return dv.toString();
}

/**
 * Valida un RUT chileno completo
 */
function validarRUT(rut) {
  if (!rut) {
    return { valido: false, rut: '', dv: '', mensaje: 'RUT no proporcionado' };
  }

  const rutLimpio = rut.replace(/[^0-9Kk]/g, '').toUpperCase();

  if (rutLimpio.length < 2) {
    return { valido: false, rut: '', dv: '', mensaje: 'RUT muy corto' };
  }

  const dvIngresado = rutLimpio.slice(-1);
  const rutSinDv = rutLimpio.slice(0, -1);

  if (!/^\d+$/.test(rutSinDv)) {
    return { valido: false, rut: '', dv: '', mensaje: 'RUT debe contener solo números' };
  }

  const dvCalculado = calcularDigitoVerificador(rutSinDv);

  if (dvCalculado !== dvIngresado) {
    return {
      valido: false,
      rut: rutSinDv,
      dv: dvIngresado,
      mensaje: `Dígito verificador incorrecto. Debería ser ${dvCalculado}`
    };
  }

  return {
    valido: true,
    rut: rutSinDv,
    dv: dvCalculado,
    mensaje: 'RUT válido'
  };
}

/**
 * Formatea un RUT para visualización
 */
function formatearRUT(rut) {
  if (!rut) return '';
  const rutLimpio = rut.replace(/[^0-9Kk]/g, '').toUpperCase();
  if (rutLimpio.length < 2) return rutLimpio;

  const dv = rutLimpio.slice(-1);
  const rutSinDv = rutLimpio.slice(0, -1);

  const rutFormateado = rutSinDv.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${rutFormateado}-${dv}`;
}

/**
 * Extrae solo los números del RUT
 */
function limpiarRUT(rut) {
  if (!rut) return '';
  return rut.replace(/[^0-9Kk]/g, '').toUpperCase();
}

module.exports = {
  calcularDigitoVerificador,
  validarRUT,
  formatearRUT,
  limpiarRUT
};
