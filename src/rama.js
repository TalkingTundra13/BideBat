// Las webs de pruebas: la beta, abierta a todos, y dev, que pide un código. Las dos llevan lo mismo.
export const DEV = location.hostname.startsWith('dev.'), PRUEBAS = DEV || location.hostname.startsWith('beta.');
