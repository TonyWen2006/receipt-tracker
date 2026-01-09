"use client";
import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  ReceiptRecord,
  calculateCategoryAmount,
  calculateMerchantRanking,
  calculateTotalAmount,
  deleteReceiptRecord,
  getReceiptRecords,
} from "@/lib/firebase-utils";
import { getLocale } from "@/lib/utils";
import ReceiptForm from "./ReceiptForm";

export default function ReceiptStats() {
  // 多语言配置
  const locale = getLocale();
  
  // 核心状态定义（修复 editRecord 类型）
  const [records, setRecords] = useState<ReceiptRecord[]>([]);
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [merchantData, setMerchantData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editRecord, setEditRecord] = useState<ReceiptRecord>(); // 修复：改为 undefined 类型
  const [filters, setFilters] = useState({
    search: "",
    category: locale.allCategories || "所有类别",
    startDate: "",
    endDate: "",
  });
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  // 监听网络状态
  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  // 加载消费记录（支持筛选）
  const fetchRecords = async () => {
    if (isOffline) return;
    setIsLoading(true);
    try {
      // 构造筛选参数
      const filterParams = {
        search: filters.search.trim() || undefined,
        category: filters.category === locale.allCategories ? undefined : filters.category,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      };
      
      // 获取数据
      const data = await getReceiptRecords(filterParams);
      setRecords(data);
      
      // 计算统计数据
      setTotalAmount(calculateTotalAmount(data));
      setCategoryData(calculateCategoryAmount(data));
      setMerchantData(calculateMerchantRanking(data));
    } catch (error) {
      alert(`${locale.error.fetch || "获取数据失败"}：${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 初始化加载 + 筛选条件变化时重新加载
  useEffect(() => {
    fetchRecords();
    // 持久化筛选条件到本地存储
    localStorage.setItem("receiptFilters", JSON.stringify(filters));
  }, [filters, isOffline, locale]);

  // 从本地存储恢复筛选条件
  useEffect(() => {
    const savedFilters = localStorage.getItem("receiptFilters");
    if (savedFilters) {
      setFilters(JSON.parse(savedFilters));
    }
  }, [locale]);

  // 筛选条件变更
  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // 重置筛选条件
  const resetFilters = () => {
    setFilters({
      search: "",
      category: locale.allCategories || "所有类别",
      startDate: "",
      endDate: "",
    });
  };

  // 编辑记录
  const handleEdit = (record: ReceiptRecord) => {
    setEditRecord(record);
    setIsEditing(true);
  };

  // 删除记录
  const handleDelete = async (id: string) => {
    if (!confirm(locale.confirmDelete || "确定要删除这条记录吗？")) return;
    try {
      await deleteReceiptRecord(id);
      fetchRecords(); // 重新加载数据
    } catch (error) {
      alert(`${locale.error.delete || "删除失败"}：${(error as Error).message}`);
    }
  };

  // 编辑完成回调
  const handleEditSuccess = () => {
    setIsEditing(false);
    setEditRecord(undefined);
    fetchRecords(); // 重新加载数据
  };

  // 趋势图数据（修复：用 getTime() 转数字排序）
  const trendData = records
    .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime())
    .map((record) => ({
      time: record.time.slice(0, 10), // 仅保留日期部分
      amount: record.totalAmount,
    }));

  // 黑白灰配色（图表专用）
  const pieColors = ["#000000", "#333333", "#666666", "#999999", "#cccccc", "#e0e0e0"];

  return (
    <div className="space-y-6">
      {/* 离线提示 */}
      {isOffline && (
        <div className="p-3 bg-gray-100 rounded text-sm text-gray-700 font-medium">
          {locale.offlineHint || "当前处于离线状态，无法加载/修改数据"}
        </div>
      )}

      {/* 筛选栏 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 搜索框 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{locale.search || "搜索"}</label>
            <Input
              placeholder={locale.searchHint || "商家/类别"}
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="border-gray-300"
              disabled={isOffline}
            />
          </div>

          {/* 类别筛选 */}
            <div className="space-y-2">
            <label className="text-sm font-medium">{locale.category}</label>
            <Select
                value={filters.category}
                onValueChange={(value) => handleFilterChange("category", value)}
                disabled={isOffline}
            >
                <SelectTrigger className="border-gray-300">
                <SelectValue placeholder={locale.category} />
                </SelectTrigger>
                <SelectContent>
                <SelectItem value={locale.allCategories}>
                    {locale.allCategories}
                </SelectItem>
                {/* 给 cat 声明 string 类型 */}
                {locale.categories.map((cat: string) => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
                </SelectContent>
            </Select>
            </div>

          {/* 开始日期 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{locale.startDate || "开始日期"}</label>
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              className="border-gray-300"
              disabled={isOffline}
            />
          </div>

          {/* 结束日期 */}
          <div className="space-y-2">
            <label className="text-sm font-medium">{locale.endDate || "结束日期"}</label>
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              className="border-gray-300"
              disabled={isOffline}
            />
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={resetFilters}
          className="mt-4 border-gray-300"
          disabled={isOffline}
        >
          {locale.resetFilter || "重置筛选"}
        </Button>
      </Card>

      {/* 编辑表单弹窗 */}
      {isEditing && (
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium">{locale.editRecord || "编辑记录"}</h3>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(false)}
            >
              × {locale.close || "关闭"}
            </Button>
          </div>
          <ReceiptForm 
            editRecord={editRecord} 
            onSuccess={handleEditSuccess} 
          />
        </Card>
      )}

      {/* 统计卡片（3列） */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 消费总额 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.totalAmount || "消费总额"}</h3>
          <p className="text-2xl font-bold">
            {locale.currency || "¥"}{isLoading ? "..." : totalAmount}
          </p>
        </Card>

        {/* 类别占比饼图 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.categoryChart || "类别占比"}</h3>
          {isLoading ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.loading || "加载中..."}
            </div>
          ) : categoryData.length === 0 ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.noRecords || "暂无记录"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={120}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={30}
                  outerRadius={40}
                  paddingAngle={2}
                  dataKey="value"
                  // 修复：percent 可能为 undefined，设置默认值 0
                  label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value) => [`${locale.currency || "¥"}${value}`, locale.amount || "金额"]} 
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 商家排行 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.merchantRanking || "商家排行"}</h3>
          {isLoading ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.loading || "加载中..."}
            </div>
          ) : merchantData.length === 0 ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.noRecords || "暂无记录"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={merchantData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip 
                  formatter={(value) => [`${locale.currency || "¥"}${value}`, locale.amount || "金额"]} 
                />
                <Bar dataKey="value" fill="#333333" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* 消费趋势图 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <h3 className="text-lg font-medium mb-4">{locale.trendChart || "消费趋势"}</h3>
        {isLoading ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.loading || "加载中..."}
          </div>
        ) : trendData.length < 2 ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.noTrendData || "数据不足，无法展示趋势"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart 
              data={trendData} 
              margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip 
                formatter={(value) => [`${locale.currency || "¥"}${value}`, locale.amount || "金额"]} 
              />
              <Line 
                type="monotone" 
                dataKey="amount" 
                stroke="#000000" 
                strokeWidth={2} 
                dot={{ fill: "#333333" }} 
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* 消费记录列表 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <h3 className="text-lg font-medium mb-4">{locale.recordList || "消费记录"}</h3>
        {isLoading ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.loading || "加载中..."}
          </div>
        ) : records.length === 0 ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.noRecords || "暂无消费记录"}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="py-2 px-4 text-left">{locale.merchant || "商家"}</th>
                  <th className="py-2 px-4 text-left">{locale.time || "时间"}</th>
                  <th className="py-2 px-4 text-left">{locale.amount || "金额"}</th>
                  <th className="py-2 px-4 text-left">{locale.category || "类别"}</th>
                  <th className="py-2 px-4 text-right">{locale.operation || "操作"}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-4">{record.merchant}</td>
                    <td className="py-2 px-4">{record.time}</td>
                    <td className="py-2 px-4">
                      {locale.currency || "¥"}{record.totalAmount.toFixed(2)}
                    </td>
                    <td className="py-2 px-4">{record.category}</td>
                    <td className="py-2 px-4 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mr-2 border-gray-300"
                        onClick={() => handleEdit(record)}
                        disabled={isOffline}
                      >
                        {locale.edit || "编辑"}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(record.id!)}
                        disabled={isOffline}
                      >
                        {locale.delete || "删除"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}