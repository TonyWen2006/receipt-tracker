export default {
  // 基础标题/按钮
  title: "AI 收据记账工具",
  uploadTitle: "上传/拍摄收据",
  selectImage: "选择图片",
  imagePreview: "图片预览",
  imageHint: "识别后图片不会保存，仅临时预览",
  recognizeBtn: "开始识别",
  manualEntryTitle: "手动录入记录",
  saveSingleBtn: "保存记录",
  saveBatchBtn: "批量保存",
  
  // 表单字段
  merchant: "商家",
  time: "时间",
  amount: "金额",
  category: "类别",
  items: "商品明细",
  addItem: "添加商品",
  deleteItem: "删除",
  itemName: "商品名称",
  itemPrice: "商品价格",
  unknownMerchant: "未知商家",
  
  // 成功提示
  success: {
    recognize: "识别成功，共找到{count}条记录",
    edit: "编辑成功",
    saveSingle: "记录保存成功",
    saveBatch: "批量保存成功"
  },
  
  // 错误提示
  error: {
    required: "{field}为必填项",
    imageFormat: "请选择JPG/PNG/GIF格式的图片",
    imageSize: "图片大小不能超过2MB",
    recognize: "识别失败：{message}",
    fetch: "获取数据失败：{message}",
    save: "保存失败：{message}",
    delete: "删除失败：{message}",
    timeFormat: "时间格式错误"
  },
  
  // 分类/筛选
  categories: ["餐饮", "交通", "购物", "娱乐", "水电", "其他"],
  allCategories: "所有类别",
  filterCategory: "消费类别",
  search: "搜索",
  searchHint: "商家/类别",
  startDate: "开始日期",
  endDate: "结束日期",
  resetFilter: "重置筛选",
  
  // 语言切换
  english: "切换为英文",
  chinese: "切换为中文",
  
  // 状态提示
  offlineHint: "当前处于离线状态，无法加载/修改数据",
  confirmDelete: "确定要删除这条记录吗？",
  loading: "加载中...",
  noRecords: "暂无记录",
  noTrendData: "数据不足，无法展示趋势",
  
  // 操作/文本
  editRecord: "编辑记录",
  close: "关闭",
  currency: "¥",
  totalAmount: "消费总额",
  categoryChart: "类别占比",
  merchantRanking: "商家排行",
  trendChart: "消费趋势",
  recordList: "消费记录",
  operation: "操作",
  edit: "编辑",
  delete: "删除"
};