let siguiente = 0;

/** Identificador local de un renglón: solo vive en esta pestaña. */
export const nuevoId = () => `m${Date.now().toString(36)}${(siguiente++).toString(36)}`;
