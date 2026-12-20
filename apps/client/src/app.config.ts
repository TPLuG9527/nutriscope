export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/ranking/index',
    'pages/evidence/index',
    'pages/food-detail/index',
    'pages/evidence-detail/index',
  ],
  window: {
    backgroundTextStyle: 'dark',
    navigationBarBackgroundColor: '#F7F6F2',
    navigationBarTitleText: '透食镜 · NutriScope',
    navigationBarTextStyle: 'black',
    backgroundColor: '#F7F6F2',
  },
  tabBar: {
    color: '#767C77',
    selectedColor: '#1E563B',
    backgroundColor: '#FAF9F6',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '查食物',
        iconPath: 'assets/tabbar/search.png',
        selectedIconPath: 'assets/tabbar/search-active.png',
      },
      {
        pagePath: 'pages/ranking/index',
        text: '营养榜',
        iconPath: 'assets/tabbar/ranking.png',
        selectedIconPath: 'assets/tabbar/ranking-active.png',
      },
      {
        pagePath: 'pages/evidence/index',
        text: '循证库',
        iconPath: 'assets/tabbar/evidence.png',
        selectedIconPath: 'assets/tabbar/evidence-active.png',
      },
    ],
  },
});
