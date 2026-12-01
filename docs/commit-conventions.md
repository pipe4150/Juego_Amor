# Convenciones de commits

Usamos Conventional Commits para que el propósito del cambio se entienda desde el historial.

## Formato

```text
tipo(alcance opcional): resumen breve en imperativo
```

## Tipos

- `feat`: funcionalidad nueva o mejora visible.
- `fix`: corrección de un error.
- `docs`: documentación solamente.
- `style`: cambios visuales o de formato sin modificar la lógica.
- `refactor`: reorganización interna sin cambiar el comportamiento.
- `test`: añadir o ajustar pruebas.
- `chore`: mantenimiento, dependencias o herramientas.

## Ejemplos

- `feat(ui): add Japanese turn avatars`
- `fix(auth): handle account form submission`
- `docs: document local privacy limitations`
- `style(ui): refine manga color palette`

Cada commit debe describir un cambio coherente. No incluyas contraseñas, nombres reales ni retos privados en el mensaje.
