import { useState, useRef } from "react";
import { Download, Upload, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function SettingsSection() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importData, setImportData] = useState<any>(null);

  const handleExport = async () => {
    try {
      const response = await fetch("/api/export", {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error("فشل التصدير");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `slash-backup-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: "نجح التصدير",
        description: "تم تصدير البيانات بنجاح",
      });
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل تصدير البيانات",
        variant: "destructive",
      });
    }
  };

  const importMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/import", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bundles"] });
      queryClient.invalidateQueries({ queryKey: ["/api/damaged"] });
      
      toast({
        title: "نجح الاستيراد",
        description: "تم استيراد البيانات بنجاح",
      });
      
      setShowImportDialog(false);
      setImportData(null);
    },
    onError: () => {
      toast({
        title: "خطأ",
        description: "فشل استيراد البيانات",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      if (!data.products || !Array.isArray(data.products)) {
        throw new Error("ملف غير صالح");
      }

      setImportData(data);
      setShowImportDialog(true);
    } catch (error) {
      toast({
        title: "خطأ",
        description: "الملف المحدد غير صالح",
        variant: "destructive",
      });
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleConfirmImport = () => {
    if (importData) {
      importMutation.mutate(importData);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-center">الإعدادات</h2>

      <div className="grid gap-6 md:grid-cols-2">
        <Card data-testid="card-export">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Download className="w-5 h-5" />
              تصدير البيانات
            </CardTitle>
            <CardDescription>
              حفظ جميع البيانات في ملف واحد
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              سيتم تصدير جميع المنتجات، المعاملات، الأرباح، القطع التالفة، والبكجات في ملف JSON واحد.
            </p>
            <Button
              onClick={handleExport}
              className="w-full gap-2"
              data-testid="button-export"
            >
              <Download className="w-4 h-4" />
              تصدير البيانات
            </Button>
          </CardContent>
        </Card>

        <Card data-testid="card-import">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              استيراد البيانات
            </CardTitle>
            <CardDescription>
              استعادة البيانات من ملف محفوظ
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-destructive mt-0.5 flex-shrink-0" />
              <p className="text-sm text-destructive">
                تحذير: سيتم استبدال جميع البيانات الحالية بالبيانات المستوردة
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleFileSelect}
              className="hidden"
              data-testid="input-import-file"
            />
            <Button
              onClick={() => fileInputRef.current?.click()}
              className="w-full gap-2"
              variant="outline"
              data-testid="button-import"
            >
              <Upload className="w-4 h-4" />
              اختيار ملف للاستيراد
            </Button>
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الاستيراد</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من استيراد البيانات؟ سيتم حذف جميع البيانات الحالية واستبدالها بالبيانات المستوردة. هذا الإجراء لا يمكن التراجع عنه.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-import">
              إلغاء
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmImport}
              className="bg-destructive hover:bg-destructive/90"
              data-testid="button-confirm-import"
            >
              {importMutation.isPending ? "جاري الاستيراد..." : "تأكيد الاستيراد"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
