<template>
  <div id="app">
    <div class="header">
      <h1>运单扫码统计系统</h1>
      <p>扫描或粘贴运单号进行统计</p >
    </div>

    <div class="stats">
      <div class="stat-item">
        <div class="stat-value">{{ totalPackages }}</div>
        <div class="stat-label">总包裹数</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ carrierCount }}</div>
        <div class="stat-label">承运商数量</div>
      </div>
    </div>

    <div class="input-section">
      <div class="input-container">
        <!--<label class="input-label">运单号扫码输入：</label>-->
        <input
            v-model="trackingNumber"
            @keyup.enter="addPackage"
            class="scan-input"
            placeholder="扫描或粘贴运单号"
            autofocus
        >
        <button @click="addPackage" class="scan-button">添加包裹</button>
      </div>
    </div>
    <!-- 扇形图-->
    <div class="chart-container">
      <div id="chart" style="width: 100%; height: 100%;"></div>
    </div>

    <div class="carrier-list">
      <div v-for="(count, carrier) in carriers" :key="carrier" class="carrier-item">
        <span class="carrier-name">{{ carrier }}</span>
        <span class="carrier-count">{{ count }} 件</span>
      </div>
    </div>

    <!-- 成功通知 -->
    <div :class="['notification', 'success', { show: showSuccessNotification }]">
      <span class="notification-icon">✓</span>
      包裹添加成功！
    </div>

    <!-- 错误通知 -->
    <div :class="['notification', 'error', { show: showErrorNotification }]">
      <span class="notification-icon">⚠</span>
      {{ errorMessage }}
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts';

export default {
  name: 'App',
  data() {
    return {
      trackingNumber: '',//运单号
      carriers: {},//承运商
      scannedNumbers: new Set(), // 用于存储已扫描的运单号
      totalPackages: 0,//总运单
      carrierCount: 0,//承运商数
      showSuccessNotification: false,
      showErrorNotification: false,
      errorMessage: '',
      chart: null//用于图表
    };
  },
  mounted() {
    this.initChart();

    // 添加一些初始数据用于演示
    const demoNumbers = [
      '4040863045',
      '4040863052',
      '00340434789990510217',
      '00340434789990510248',
      '1ZX624F96895114877',
      '1ZX624F96815730904',
      '01415107369396',
      '01415107369390',
      '01415107369387'
    ];

    // 添加示例数据
    demoNumbers.forEach(num => {
      this.trackingNumber = num;
      this.addPackage();
    });
  },
  methods: {
    // 识别承运商，这里偷个懒仅靠识别前缀
    identifyCarrier(trackingNum) {
      const num = trackingNum.trim();

      if (num.startsWith('4040')) {
        return 'GEL';
      } else if (num.startsWith('003404')) {
        return 'DHL';
      } else if (num.startsWith('1ZX')) {
        return 'UPS';
      } else if (num.startsWith('01415')) {
        return 'DPD';
      }

      return '未知承运商';
    },

    // 提示通知信息
    showNotification(type, message = '') {
      if (type === 'success') {
        this.showSuccessNotification = true;
        setTimeout(() => {
          this.showSuccessNotification = false;
        }, 2000);
      } else if (type === 'error') {
        this.errorMessage = message;
        this.showErrorNotification = true;
        setTimeout(() => {
          this.showErrorNotification = false;
        }, 3000);
      }
    },

    // 添加运单，去除其中的空格符号再添加
    addPackage() {
      const trackingNum = this.trackingNumber.trim();

      // 空输入检查（汉字不做检查）
      if (!trackingNum) {
        this.showNotification('error', '请输入运单号');
        return;
      }

      // 检查是否重复
      if (this.scannedNumbers.has(trackingNum)) {
        this.showNotification('error', `运单号 ${trackingNum} 已扫描过`);
        this.trackingNumber = '';
        return;
      }

      const carrier = this.identifyCarrier(trackingNum);

      // 初始化承运商计数
      if (!this.carriers[carrier]) {
        this.carriers[carrier] = 0;
      }

      // 更新数据
      this.carriers[carrier]++;
      this.totalPackages++;
      this.scannedNumbers.add(trackingNum); // 添加到已扫描集合
      this.carrierCount = Object.keys(this.carriers).length;

      // 显示成功通知
      this.showNotification('success');

      // 清空输入框
      this.trackingNumber = '';

      // 更新图表
      this.updateChart();

      // 控制台输出调试信息（可选）
      console.log(`已添加运单号: ${trackingNum}, 承运商: ${carrier}`);
      console.log('已扫描运单号:', Array.from(this.scannedNumbers));
    },

    // 初始化图表
    initChart() {
      const chartDom = document.getElementById('chart');
      this.chart = echarts.init(chartDom);
      this.updateChart();

      // 窗口大小变化时重绘图表
      window.addEventListener('resize', () => {
        if (this.chart) {
          this.chart.resize();
        }
      });
    },

    // 更新图表
    updateChart() {
      if (!this.chart) return;
      //数组遍历
      const data = Object.entries(this.carriers).map(([name, value]) => ({
        value, name
      }));
      //数据准备以及数据格式化
      const option = {
        tooltip: {
          trigger: 'item',
          formatter: '{a} <br/>{b}: {c} ({d}%)'
        },
        legend: {
          bottom: 1,
          itemWidth: 18,
          itemHeight: 18,
          textStyle: {
            fontSize: 10
          }
        },
        color: ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'],
        series: [
          {
            name: '包裹分布',
            type: 'pie',
            radius: ['35%', '70%'],
            avoidLabelOverlap: false,
            itemStyle: {
              borderRadius: 2,
              borderColor: '#fff',
              borderWidth: 1
            },
            label: {
              show: true,
              //formatter: '{b}: {c} ({d}%)',//百分比取小数点后两位
              formatter: function(params) {//百分比取整
                const percentInt = Math.round(params.percent);
                return `${params.name}\n${params.value} (${percentInt}%)`;
              },
              fontSize: 12,

            },
            emphasis: {
              label: {
                fontSize: 14,
                fontWeight: 'bold'
              }
            },
            labelLine: {
              length: 15,
              length2: 15
            },
            data: data
          }
        ]
      };

      this.chart.setOption(option);
    },
      }
};
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: 'Arial', sans-serif;
}

body {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 10px;
}

#app {
  width: 100%;
  max-width: 400px;
  height: 740px;
  background: white;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
}

.header {
  background: linear-gradient(135deg, #3494E6 0%, #3457E6 100%);
  color: white;
  padding: 10px;
  text-align: center;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.header h1 {
  font-size: 1.5rem;
  margin-bottom: 5px;
}

.stats {
  display: flex;
  justify-content: space-around;
  padding: 10px 10px;
  background: #f8f9fa;
  border-bottom: 1px solid #eaeaea;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 1.8rem;
  font-weight: bold;
  color: #3457E6;
}

.stat-label {
  font-size: 0.8rem;
  color: #6c757d;
}

.input-section {
  padding: 20px;
  border-bottom: 10px solid #eaeaea;
}

.input-container {
  display: flex;
  flex-direction: column;
}

.input-label {
  margin-bottom: 8px;
  font-weight: bold;
  color: #343a40;
}

.scan-input {
  padding: 15px;
  border: 2px solid #3494E6;
  border-radius: 8px;
  font-size: 1.1rem;
  margin-bottom: 15px;
  transition: border-color 0.3s;
}

.scan-input:focus {
  outline: none;
  border-color: #3457E6;
  box-shadow: 0 0 0 3px rgba(52, 151, 230, 0.2);
}

.scan-button {
  background: linear-gradient(135deg, #3494E6 0%, #3457E6 100%);
  color: white;
  border: none;
  padding: 15px;
  border-radius: 8px;
  font-size: 1.1rem;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

.scan-button:active {
  transform: scale(0.98);
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.1);
}

.chart-container {
  flex: 1;
  padding: 10px;
  min-height: 300px;
}

.carrier-list {
  padding: 15px;
  background: #f8f9fa;
  border-top: 1px solid #eaeaea;
  max-height: 180px;
  overflow-y: auto;
}

.carrier-item {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #eaeaea;
}

.carrier-name {
  font-weight: bold;
}

.carrier-count {
  color: #3457E6;
  font-weight: bold;
}

.notification {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 20px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  opacity: 0;
  transition: opacity 0.3s;
  display: flex;
  align-items: center;
  z-index: 1000;
}

.notification.success {
  background: #4CAF50;
  color: white;
}

.notification.error {
  background: #f44336;
  color: white;
}

.notification-icon {
  margin-right: 8px;
  font-weight: bold;
}

.notification.show {
  opacity: 1;
}

/* 响应式调整 */
@media (max-height: 740px) {
  #app {
    height: 100vh;
    border-radius: 0;
    max-width: 100%;
  }

  .chart-container {
    min-height: 300px;
  }

  .carrier-list {
    max-height: 150px;
  }
}
</style>