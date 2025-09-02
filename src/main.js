import { createApp } from 'vue'
import App from './App.vue'
import * as echarts from 'echarts'

//createApp(App).mount('#app')
const app = createApp(App)
app.config.globalProperties.$echarts = echarts
app.mount('#app')