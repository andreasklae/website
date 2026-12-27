const files = import.meta.glob('./img/*.webp', { eager: true, import: 'default' })

export const img = (name) => files[`./img/${name}.webp`]
