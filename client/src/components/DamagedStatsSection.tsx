import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, FileDown, Edit, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { DamagedItem } from "@shared/schema";

export function DamagedStatsSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchName, setSearchName] = useState("");
  const [searchDate, setSearchDate] = useState("");

  const { data: damagedItems = [], isLoading } = useQuery<DamagedItem[]>({
    queryKey: ["/api/damaged"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/damaged/${id}`, undefined);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/damaged"] });
      toast({ title: "تم حذف السجل بنجاح" });
    },
  });

  const filteredItems = damagedItems.filter((item) => {
    const matchesName = !searchName || item.name.toLowerCase().includes(searchName.toLowerCase());
    const matchesDate = !searchDate || item.date === searchDate;
    return matchesName && matchesDate;
  });

  const handleDelete = (id: string) => {
    if (confirm("هل تريد حذف هذا السجل؟")) {
      deleteMutation.mutate(id);
    }
  };

  const handleExportPDF = () => {
    // TODO: Implement PDF export
    toast({
      title: "قريباً",
      description: "ميزة تصدير PDF ستكون متاحة قريباً",
    });
  };

  if (isLoading) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="h-20 bg-muted" />
        <CardContent className="h-64 bg-muted/50" />
      </Card>
    );
  }

  return (
    <Card className="shadow-md">
      <CardHeader className="space-y-0 pb-4">
        <CardTitle className="text-xl mb-4">إحصائيات القطع التالفة</CardTitle>

        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="بحث باسم البضاعة..."
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              className="pr-10"
              data-testid="input-search-damaged-name"
            />
          </div>

          <Input
            type="date"
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
            className="md:w-48"
            data-testid="input-search-damaged-date"
          />

          <Button
            variant="outline"
            onClick={handleExportPDF}
            className="gap-2"
            data-testid="button-export-damaged-pdf"
          >
            <FileDown className="w-4 h-4" />
            تصدير PDF
          </Button>
        </div>
      </CardHeader>

      <CardContent className="overflow-x-auto">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">
              {damagedItems.length === 0
                ? "لا توجد قطع تالفة مسجلة"
                : "لم يتم العثور على نتائج للبحث"}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>اسم البضاعة</TableHead>
                <TableHead>الكمية التالفة</TableHead>
                <TableHead>تاريخ الإضافة</TableHead>
                <TableHead>إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell className="font-bold text-destructive">
                    {item.qty}
                  </TableCell>
                  <TableCell>{item.date}</TableCell>
                  <TableCell>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(item.id)}
                      data-testid={`button-delete-damaged-${item.id}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {filteredItems.length > 0 && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">إجمالي القطع التالفة</p>
            <p className="text-2xl font-bold text-destructive">
              {filteredItems.reduce((sum, item) => sum + item.qty, 0)} قطعة
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
