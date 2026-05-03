import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

const [repositoryOwner, repositoryName] =
  process.env.GITHUB_REPOSITORY?.split('/') ?? []

const normalizeBasePath = (path) => {
  const basePath = path || '/'
  const withLeadingSlash = basePath.startsWith('/') ? basePath : `/${basePath}`

  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`
}

const githubPagesBasePath =
  process.env.GITHUB_ACTIONS && repositoryName
    ? repositoryName === `${repositoryOwner}.github.io`
      ? '/'
      : `/${repositoryName}/`
    : '/'

const basePath = normalizeBasePath(process.env.BASE_PATH || githubPagesBasePath)

// https://vitejs.dev/config/
export default defineConfig({
  base: basePath,
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  }
})
