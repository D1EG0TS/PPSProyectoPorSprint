# Guía de GitHub - ExProof System

## Información del Repositorio

| Campo | Valor |
|-------|-------|
| **Nombre** | `exproof-system` |
| **Visibilidad** | Privado |
| **Propietario** | D1EG0TS |
| **URL** | https://github.com/D1EG0TS/exproof-system |

---

## Estructura de Ramas

```
exproof-system/
│
├── production              (Protected) ─── Deploy automático
│   └── merge desde main
│
├── main                   (Protected) ─── Código estable
│   └── merge desde develop
│
├── develop                (Integración)
│   └── merge de features
│
├── feature/auth-jwt       (Diego)
│
├── feature/inventory      (Abraham - después Fase 1)
│
└── ...
```

---

## Roles de Ramas

| Rama | Tipo | Protección | Merge desde |
|------|------|-----------|------------|
| `production` | Protected | PR + 1 approval | `main` |
| `main` | Protected | PR (sin approval) | `develop` |
| `develop` | Development | Libre | Features |
| `feature/*` | Feature | Libre | `develop` |
| `bugfix/*` | Bugfix | Libre | `develop` |

---

## Configuración de Branch Protection

### production (Producción Real)

```
Settings > Branches > Add rule:

Branch name pattern: production

☑ Require a pull request before merging
  Require 1 approval(s)
☑ Dismiss stale reviews
☑ Require status checks to pass before merging
☑ Do not allow bypassing the above settings
☑ Do not allow force pushes
☑ Do not allow deletions
```

### main (Staging/Pre-producción)

```
Branch name pattern: main

☑ Require a pull request before merging
  Require 0 approval(s) - confianza entre devs
☑ Dismiss stale reviews
☑ Do not allow force pushes
☑ Do not allow deletions
```

### develop (Desarrollo)

```
Branch name pattern: develop

(No restrictions - libre para merges)
☑ Do not allow force pushes
```

---

## Configuración Local

### 1. Clonar Repositorio

```bash
# Clonar el repositorio
git clone https://github.com/D1EG0TS/exproof-system.git
cd exproof-system

# Verificar remotes
git remote -v
```

### 2. Configurar Git

```bash
# Configurar usuario (reemplazar con datos reales)
git config user.name "Diego"
git config user.email "al222010028@gmail.com"

# Configurar para todos los repos (opcional)
git config --global user.name "Diego"
git config --global user.email "al222010028@gmail.com"
```

### 3. Autenticación GitHub

```bash
# Verificar GitHub CLI
gh auth status

# Si no está autenticado:
gh auth login
# → GitHub.com
# → HTTPS
# → Login with web browser
```

---

## Workflow de Desarrollo

### Flujo Completo

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           WORKFLOW DE DESARROLLO                            │
│                                                                              │
│  1. Crear/actualizar rama de feature                                       │
│     git checkout -b feature/auth-jwt                                        │
│                                                                              │
│  2. Desarrollar y hacer commits                                            │
│     git add .                                                              │
│     git commit -m "feat(auth): implementar JWT"                            │
│                                                                              │
│  3. Push y crear PR                                                       │
│     git push -u origin feature/auth-jwt                                    │
│     gh pr create --base develop                                            │
│                                                                              │
│  4. Code review (opcional entre ustedes)                                   │
│                                                                              │
│  5. Merge a develop                                                       │
│     gh pr merge                                                            │
│                                                                              │
│  6. Testing en develop                                                    │
│                                                                              │
│  7. Merge a main                                                          │
│     gh pr create --base main                                               │
│     gh pr merge                                                            │
│                                                                              │
│  8. Merge a production                                                    │
│     gh pr create --base production                                         │
│     gh pr merge                                                            │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Comandos Rápidos

### Ramas

```bash
# Ver ramas locales
git branch

# Ver todas las ramas (incluyendo remotas)
git branch -a

# Crear rama desde develop
git checkout -b feature/auth-jwt develop

# Cambiar de rama
git checkout develop
git checkout feature/auth-jwt

# Eliminar rama local
git branch -d feature/auth-jwt

# Eliminar rama remota
git push origin --delete feature/auth-jwt
```

### Commits

```bash
# Ver estado
git status

# Agregar archivos
git add .                     # Todos los archivos
git add archivo.ts           # Archivo específico
git add . -p                 # Interactivo (parches)

# Commit
git commit -m "feat(auth): mensaje descriptivo"

# Modificar último commit (si olvidaron algo)
git add .
git commit --amend --no-edit

# Ver historial
git log --oneline -10
```

### Sincronización

```bash
# Actualizar develop local desde remoto
git checkout develop
git pull origin develop

# Traer cambios de develop a feature
git checkout feature/auth-jwt
git merge develop

# Subir cambios
git push origin feature/auth-jwt
```

### Pull Requests

```bash
# Crear PR
gh pr create --base develop --title "feat: auth JWT" --body "Descripción"

# Ver PRs abiertos
gh pr list

# Ver PR en navegador
gh pr view 123 --web

# Merge PR
gh pr merge 123 --squash --delete-branch

# Aprobar PR
gh pr review 123 --approve
```

---

## Convenciones de Commits

### Formato

```
<tipo>(<módulo>): <descripción>

[opcional: cuerpo]

[opcional: footer]
```

### Tipos

| Tipo | Uso |
|------|-----|
| `feat` | Nueva funcionalidad |
| `fix` | Corrección de bug |
| `docs` | Documentación |
| `style` | Formato, style (sin cambio de lógica) |
| `refactor` | Refactorización |
| `test` | Tests |
| `chore` | Mantenimiento, configs |

### Ejemplos

```bash
# Feature nueva
git commit -m "feat(auth): implementar login con JWT"

# Bug fix
git commit -m "fix(inventory): corregir stock negativo"

# Documentación
git commit -m "docs: actualizar README con instrucciones"

# Refactor
git commit -m "refactor(api): extraer validación a middleware"

# Múltiples cambios en un commit
git commit -m "feat(users): agregar CRUD completo

- Implementar listar usuarios
- Implementar crear usuario
- Implementar actualizar usuario
- Implementar eliminar usuario"
```

---

## Resolución de Conflictos

### 1. Traer cambios de develop

```bash
git checkout feature/auth-jwt
git fetch origin
git merge origin/develop
```

### 2. Resolver conflictos

```
<<<<<<< HEAD (tu código)
const x = 1;
=======
const x = 2;
>>>>>>> origin/develop
```

Mantener el código correcto o combinarlo.

### 3. Completar merge

```bash
git add .
git commit -m "merge: resolver conflictos con develop"
git push origin feature/auth-jwt
```

---

## Checklist antes de Merge

```
□ Código probado localmente
□ Build pasa (pnpm build)
□ Lint pasa (pnpm lint)
□ Tests pasan (pnpm test)
□ No hay console.log o debugger
□ Commits descriptivos
□ PR con descripción clara
□ Feature funciona según requisitos
```

---

## Comandos de Emergencia

```bash
# Deshacer último commit (sin push)
git reset --soft HEAD~1

# Deshacer cambios no guardados
git checkout -- .

# Guardar cambios temporalmente (stash)
git stash
git stash pop

# Ver qué cambió en un archivo
git diff archivo.ts

# Reset hard (⚠️ peligroso)
git reset --hard origin/develop
```

---

## Recursos

- [GitHub Docs](https://docs.github.com/es)
- [Git Flow](https://nvie.com/posts/a-successful-git-branching-model/)
- [Conventional Commits](https://www.conventionalcommits.org/)

---

*Última actualización: $(date)*
