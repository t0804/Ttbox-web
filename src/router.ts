import { createRouter, createWebHashHistory } from 'vue-router'
import Layout from './components/Layout.vue'
import { ensureRole } from './utils/session'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/admin',
      name: 'admin',
      component: () => import('./pages/Admin.vue')
    },
    {
      path: '/',
      component: Layout,
      children: [
        { path: '', redirect: '/toolbox' },
        {
          path: 'toolbox',
          name: 'toolbox',
          component: () => import('./pages/Toolbox.vue')
        },
        {
          path: 'toolbox/:id',
          name: 'plugin',
          component: () => import('./pages/PluginView.vue')
        },
        {
          path: 'code-library',
          name: 'code-library',
          component: () => import('./pages/CodeLibrary.vue')
        },
        {
          path: 'others',
          name: 'others',
          component: () => import('./pages/Others.vue')
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('./pages/Settings.vue')
        }
      ]
    }
  ]
})

// 游客只能访问代码库；管理后台允许未登录打开（登录页）
router.beforeEach(async (to) => {
  const role = await ensureRole()
  if (role === 'guest' && to.path !== '/code-library' && to.path !== '/admin') {
    return { path: '/code-library' }
  }
  return true
})

export default router
