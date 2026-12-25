/**
 * Pruebas de extremo a extremo con WebdriverIO + Appium (UiAutomator2)
 * sobre el emulador Android con la compilación de desarrollo.
 * Flujo: ver eventos -> crear un evento -> asistir -> ver la confirmación.
 *
 * Los selectores usan las etiquetas de accesibilidad de la aplicación.
 * Las tarjetas de evento anuncian «Título, fecha, en lugar», por lo que
 * se buscan por descripción parcial (descriptionContains) y no por el
 * título exacto. La confirmación «¡Asistirás!» es texto en pantalla,
 * así que se busca por texto parcial.
 */
const tarjetaPorTitulo = (titulo: string) =>
  $(`android=new UiSelector().descriptionContains("${titulo}")`);

const textoQueContiene = (texto: string) =>
  $(`android=new UiSelector().textContains("${texto}")`);

describe('EventGo — flujo principal', () => {
  it('muestra los eventos y permite crear uno nuevo', async () => {
    // Parte de un estado conocido: trae la aplicación al frente y
    // vuelve a Inicio si quedó en otra pestaña o en el detalle.
    await browser.activateApp('cl.ipss.eventgo');
    for (let i = 0; i < 4; i++) {
      if (await $('~Crear evento').isDisplayed().catch(() => false)) break;
      const pestañaInicio = $('android=new UiSelector().descriptionContains("Inicio")');
      if (await pestañaInicio.isDisplayed().catch(() => false)) {
        await pestañaInicio.click();
      } else {
        await browser.back();
      }
    }
    const crearEvento = $('~Crear evento');
    await crearEvento.waitForDisplayed({ timeout: 30000 });
    await crearEvento.click();
    await $('~Título del evento').setValue('Evento E2E');
    await $('~Lugar del evento').setValue('Centro Cultural');
    await browser.execute('mobile: scrollGesture', {
      left: 50,
      top: 220,
      width: 620,
      height: 900,
      direction: 'down',
      percent: 0.8,
    });
    await $('~Guardar evento').click();

    // La tarjeta puede quedar fuera de pantalla en la lista ordenada
    // por cercanía: se busca desplazando la lista hacia abajo y arriba.
    const tarjeta = tarjetaPorTitulo('Evento E2E');
    let visible = await tarjeta.isDisplayed().catch(() => false);
    for (let i = 0; i < 6 && !visible; i++) {
      await browser.execute('mobile: scrollGesture', {
        left: 50, top: 400, width: 620, height: 900,
        direction: i < 3 ? 'down' : 'up', percent: 0.8,
      });
      visible = await tarjeta.isDisplayed().catch(() => false);
    }
    await tarjeta.waitForDisplayed({ timeout: 30000 });
    await tarjeta.click();

    // Con datos persistentes (noReset) la asistencia puede venir ya
    // confirmada de una corrida anterior: se aceptan ambos estados.
    const asistir = $('~Asistiré');
    const confirmada = textoQueContiene('Asistencia confirmada');
    await browser.waitUntil(
      async () => (await asistir.isDisplayed().catch(() => false)) || (await confirmada.isDisplayed().catch(() => false)),
      { timeout: 30000 },
    );
    if (await asistir.isDisplayed().catch(() => false)) {
      await asistir.click();
    }
    await expect(textoQueContiene('Asistirás')).toBeDisplayed();

    // Cierra el aviso de confirmación si quedó abierto.
    for (const texto of ['Aceptar', 'OK']) {
      const aceptar = textoQueContiene(texto);
      if (await aceptar.isDisplayed().catch(() => false)) {
        await aceptar.click();
        break;
      }
    }
    await browser.back();
  });

  it('busca eventos desde la pestaña Buscar', async () => {
    // Parte de un estado conocido: trae la aplicación al frente y
    // espera la pantalla de Inicio antes de buscar la pestaña.
    await browser.activateApp('cl.ipss.eventgo');
    // La prueba anterior puede dejar la aplicación en el detalle:
    // vuelve atrás hasta ver Inicio, sin salir de la aplicación.
    for (let i = 0; i < 4; i++) {
      if (await $('~Crear evento').isDisplayed().catch(() => false)) break;
      await browser.back();
    }
    await $('~Crear evento').waitForDisplayed({ timeout: 30000 });
    const pestañaBuscar = $('android=new UiSelector().descriptionContains("Buscar")');
    await pestañaBuscar.waitForDisplayed({ timeout: 30000 });
    await pestañaBuscar.click();
    await $('~Buscar eventos').setValue('Feria');
    await expect(tarjetaPorTitulo('Feria Tech 2026')).toBeDisplayed();
  });
});
