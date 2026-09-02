import { createRouter, createWebHashHistory } from 'vue-router'
import Layout from './components/Layout.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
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

export default router
