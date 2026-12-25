import * as SecureStore from 'expo-secure-store';

/**
 * Almacén seguro del sistema (Keychain en iOS, Keystore en Android).
 * En la vista previa web SecureStore no está disponible, así que se usa
 * una memoria temporal de la sesión para que la app siga funcionando.
 */
const memoria = new Map<string, string>();

export async function guardarSeguro(clave: string, valor: string): Promise<void> {
  memoria.set(clave, valor);
  try {
    await SecureStore.setItemAsync(clave, valor);
  } catch {
    // Vista previa web: queda solo en memoria de la sesión.
  }
}

export async function leerSeguro(clave: string): Promise<string | null> {
  try {
    const valor = await SecureStore.getItemAsync(clave);
    if (valor !== null) return valor;
  } catch {
    // Vista previa web.
  }
  return memoria.get(clave) ?? null;
}

export async function borrarSeguro(clave: string): Promise<void> {
  memoria.delete(clave);
  try {
    await SecureStore.deleteItemAsync(clave);
  } catch {
    // Vista previa web.
  }
}
