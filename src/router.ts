import { createRouter, createWebHashHistory } from 'vue-router'
import Home from './pages/Home.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'home', component: Home },
    {
      path: '/plugin/:id',
      name: 'plugin',
      component: () => import('./pages/PluginView.vue')
    }
  ]
})

export default router
