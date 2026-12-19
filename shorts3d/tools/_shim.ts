// entorno falso de navegador para poder importar las historias desde node (texturas de canvas)
(globalThis as any).self = globalThis;
const noop: any = new Proxy({}, {get: () => () => noop});
(globalThis as any).document = {createElement: () => ({width: 0, height: 0, getContext: () => noop, style: {}})};
