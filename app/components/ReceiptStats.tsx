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
  Legend,
} from "recharts";
import {
  ReceiptRecord,
  calculateCategoryAmount,
  calculateMerchantRanking,
  calculateTotalAmount,
  deleteReceiptRecord,
  getReceiptRecords,
} from "@/lib/firebase-utils";
import { getLocale, isValidDateTime } from "@/lib/utils";
import ReceiptForm from "./ReceiptForm";

export default function ReceiptStats() {
  const locale = getLocale();
  const [records, setRecords] = useState<ReceiptRecord[]>([]);
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [merchantData, setMerchantData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editRecord, setEditRecord] = useState<ReceiptRecord | null>(null);
  const [filters, setFilters] = useState({
    search: "",
    category: locale.allCategories,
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
      const data = await getReceiptRecords(filters);
      setRecords(data);
      setTotalAmount(calculateTotalAmount(data));
      setCategoryData(calculateCategoryAmount(data));
      setMerchantData(calculateMerchantRanking(data));
    } catch (error) {
      alert((error as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  // 初始化加载+筛选条件变更时重新加载
  useEffect(() => {
    fetchRecords();
    // 保存筛选条件到 localStorage
    localStorage.setItem("receiptFilters", JSON.stringify(filters));
  }, [filters, isOffline]);

  // 从 localStorage 加载筛选条件
  useEffect(() => {
    const savedFilters = localStorage.getItem("receiptFilters");
    if (savedFilters) {
      setFilters(JSON.parse(savedFilters));
    }
  }, []);

  // 处理筛选条件变更
  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters({ ...filters, [key]: value });
  };

  // 重置筛选条件
  const resetFilters = () => {
    setFilters({
      search: "",
      category: locale.allCategories,
      startDate: "",
      endDate: "",
    });
  };

  // 处理编辑记录
  const handleEdit = (record: ReceiptRecord) => {
    setEditRecord(record);
    setIsEditing(true);
  };

  // 处理删除记录
  const handleDelete = async (id: string) => {
    if (window.confirm(`确定要删除这条记录吗？`)) {
      try {
        await deleteReceiptRecord(id);
        fetchRecords(); // 刷新记录
      } catch (error) {
        alert((error as Error).message);
      }
    }
  };

  // 编辑/保存成功后关闭编辑模式
  const handleEditSuccess = () => {
    setIsEditing(false);
    setEditRecord(null);
    fetchRecords(); // 刷新记录
  };

  // 格式化趋势图数据
  const trendData = records
    .sort((a, b) => new Date(a.time) - new Date(b.time))
    .map((record) => ({
      time: record.time.slice(0, 10), // 仅显示日期
      amount: record.totalAmount,
    }));

  // 黑白灰配色（图表用）
  const pieColors = ["#000000", "#333333", "#666666", "#999999", "#cccccc", "#e0e0e0"];

  return (
    <div className="space-y-6">
      {/* 离线提示 */}
      {isOffline && (
        <div className="p-3 bg-gray-100 rounded text-sm text-gray-700 font-medium">
          {locale.offlineHint}
        </div>
      )}

      {/* 筛选栏 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* 搜索框 */}
          <div className="space-y-2">
            <Input
              placeholder={locale.searchPlaceholder}
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              className="border-gray-300"
            />
          </div>

          {/* 类别筛选 */}
          <div className="space-y-2">
            <Select
              value={filters.category}
              onValueChange={(value) => handleFilterChange("category", value)}
            >
              <SelectTrigger className="border-gray-300">
                <SelectValue placeholder={locale.filterCategory} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={locale.allCategories}>{locale.allCategories}</SelectItem>
                {locale.categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* 开始日期 */}
          <div className="space-y-2">
            <Input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              className="border-gray-300"
            />
          </div>

          {/* 结束日期 */}
          <div className="space-y-2">
            <Input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              className="border-gray-300"
            />
          </div>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={resetFilters}
          className="mt-4 border-gray-300"
        >
          重置筛选
        </Button>
      </Card>

      {/* 编辑表单（弹窗式） */}
      {isEditing && (
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsEditing(false)}
            className="float-right mb-2"
          >
            × 关闭
          </Button>
          <ReceiptForm editRecord={editRecord} onSuccess={handleEditSuccess} />
        </Card>
      )}

      {/* 统计指标卡片（3列布局） */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 消费总额 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.totalAmount}</h3>
          <p className="text-2xl font-bold">
            {locale.language === "zh" ? "¥" : "HK$"}{isLoading ? "..." : totalAmount}
          </p>
        </Card>

        {/* 类别占比饼图 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.categoryChart}</h3>
          {isLoading ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.loading}
            </div>
          ) : categoryData.length === 0 ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.noRecords}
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
                  fill="#8884d8"
                  paddingAngle={2}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${locale.language === "zh" ? "¥" : "HK$"}${value}`, "金额"]} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        {/* 商家排行 */}
        <Card className="p-4 bg-white border border-gray-200 shadow-sm">
          <h3 className="text-lg font-medium mb-2">{locale.merchantRanking}</h3>
          {isLoading ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.loading}
            </div>
          ) : merchantData.length === 0 ? (
            <div className="w-full h-32 flex items-center justify-center text-gray-500">
              {locale.noRecords}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={merchantData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value) => [`${locale.language === "zh" ? "¥" : "HK$"}${value}`, "消费金额"]} />
                <Bar dataKey="value" fill="#333333" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      {/* 消费趋势图 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <h3 className="text-lg font-medium mb-4">{locale.trendChart}</h3>
        {isLoading ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.loading}
          </div>
        ) : trendData.length < 2 ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.noTrendData}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="time" />
              <YAxis />
              <Tooltip formatter={(value) => [`${locale.language === "zh" ? "¥" : "HK$"}${value}`, "消费金额"]} />
              <Line type="monotone" dataKey="amount" stroke="#000000" strokeWidth={2} dot={{ fill: "#333333" }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </Card>

      {/* 消费记录列表 */}
      <Card className="p-4 bg-white border border-gray-200 shadow-sm">
        <h3 className="text-lg font-medium mb-4">{locale.recordList}</h3>
        {isLoading ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.loading}
          </div>
        ) : records.length === 0 ? (
          <div className="w-full h-64 flex items-center justify-center text-gray-500">
            {locale.noRecords}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="py-2 px-4 text-left">{locale.merchant}</th>
                  <th className="py-2 px-4 text-left">{locale.time}</th>
                  <th className="py-2 px-4 text-left">{locale.amount}</th>
                  <th className="py-2 px-4 text-left">{locale.category}</th>
                  <th className="py-2 px-4 text-right">{locale.editRecord}</th>
                </tr>
              </thead>
              <tbody>
                {records.map((record) => (
                  <tr key={record.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-2 px-4">{record.merchant}</td>
                    <td className="py-2 px-4">{record.time}</td>
                    <td className="py-2 px-4">{locale.language === "zh" ? "¥" : "HK$"}{record.totalAmount.toFixed(2)}</td>
                    <td className="py-2 px-4">{record.category}</td>
                    <td className="py-2 px-4 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="mr-2 border-gray-300"
                        onClick={() => handleEdit(record)}
                      >
                        {locale.editRecord}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(record.id!)}
                        disabled={isOffline}
                      >
                        {locale.deleteRecord}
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