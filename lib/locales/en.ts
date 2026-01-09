export default {
  // 基础标题/按钮
  title: "AI Receipt Tracker",
  uploadTitle: "Upload/Scan Receipt",
  selectImage: "Select Image",
  imagePreview: "Image Preview",
  imageHint: "Image won't be saved, only temporary preview",
  recognizeBtn: "Start Recognition",
  manualEntryTitle: "Manual Entry",
  saveSingleBtn: "Save Record",
  saveBatchBtn: "Batch Save",
  
  // 表单字段
  merchant: "Merchant",
  time: "Time",
  amount: "Amount",
  category: "Category",
  items: "Items",
  addItem: "Add Item",
  deleteItem: "Delete",
  itemName: "Item Name",
  itemPrice: "Item Price",
  unknownMerchant: "Unknown Merchant",
  
  // 成功提示
  success: {
    recognize: "Recognition success, {count} records found",
    edit: "Edit success",
    saveSingle: "Record saved",
    saveBatch: "Batch save success"
  },
  
  // 错误提示
  error: {
    required: "{field} is required",
    imageFormat: "Please select JPG/PNG/GIF image",
    imageSize: "Image size cannot exceed 2MB",
    recognize: "Recognition failed: {message}",
    fetch: "Fetch data failed: {message}",
    save: "Save failed: {message}",
    delete: "Delete failed: {message}",
    timeFormat: "Invalid time format"
  },
  
  // 分类/筛选
  categories: ["Food", "Transport", "Shopping", "Entertainment", "Utilities", "Others"],
  allCategories: "All Categories",
  filterCategory: "Category",
  search: "Search",
  searchHint: "Merchant/Category",
  startDate: "Start Date",
  endDate: "End Date",
  resetFilter: "Reset Filter",
  
  // 语言切换
  english: "Switch to English",
  chinese: "Switch to Chinese",
  
  // 状态提示
  offlineHint: "Currently offline, cannot load/modify data",
  confirmDelete: "Are you sure to delete this record?",
  loading: "Loading...",
  noRecords: "No records",
  noTrendData: "Insufficient data to show trend",
  
  // 操作/文本
  editRecord: "Edit Record",
  close: "Close",
  currency: "HK$",
  totalAmount: "Total Amount",
  categoryChart: "Category Distribution",
  merchantRanking: "Merchant Ranking",
  trendChart: "Spending Trend",
  recordList: "Records List",
  operation: "Operation",
  edit: "Edit",
  delete: "Delete"
};