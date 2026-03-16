# Guia de Publicacion en GitHub

## Estado actual

El proyecto ya fue preparado localmente con estructura documental y archivos base de repositorio.

## Pasos recomendados

### 1. Inicializar el repositorio local

```powershell
git init -b main
git add .
git status
```

### 2. Configurar identidad de Git si aun no existe

```powershell
git config --global user.name "Tu Nombre"
git config --global user.email "tu-correo@dominio.com"
```

### 3. Crear el primer commit

```powershell
git commit -m "feat: formaliza repo e integra importacion escolar inicial"
```

### 4. Crear repositorio remoto en GitHub

Crear un repositorio nuevo, por ejemplo:
- `sistema-administrativo-escolar`

### 5. Vincular remoto y subir

```powershell
git remote add origin https://github.com/TU_USUARIO/sistema-administrativo-escolar.git
git push -u origin main
```

## Recomendaciones

- revisar `.env` antes de publicar
- no subir bases SQLite locales ni logs
- no subir archivos temporales de importacion
- mantener actualizados `CHANGELOG.md` e `INFORME_CIERRE_PROYECTO.md`
