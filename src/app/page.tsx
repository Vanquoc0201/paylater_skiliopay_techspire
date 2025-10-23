'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Loader2, CheckCircle2, XCircle } from 'lucide-react'; 
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import './globals.css';
interface InstallmentPlan {
  id: string;
  label: string;
  months: number;
  perMonth: number;
  totalAmount: number;
}

interface InstallmentScheduleItem {
  month: number;
  amount: number;
  dueDate: string; // Sử dụng định dạng YYYY-MM-DD
}

export default function Home() {
  // 0: Initial (Product page), 1: Checking eligibility, 2: Select plan, 3: Confirming payment, 4: Payment result
  const [currentStep, setCurrentStep] = useState(0);
  const [checking, setChecking] = useState(false);
  const [eligible, setEligible] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null); // Dùng null để phân biệt lỗi chưa có với lỗi trống
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null); // planId
  const [installmentSchedule, setInstallmentSchedule] = useState<InstallmentScheduleItem[]>([]);

  const MOCK_TRANSACTION_AMOUNT = 2500000; // 2.500.000 VND

  const MOCK_PLANS: InstallmentPlan[] = [
    { id: 'plan-3-months', label: '3 tháng', months: 3, perMonth: MOCK_TRANSACTION_AMOUNT / 3, totalAmount: MOCK_TRANSACTION_AMOUNT },
    { id: 'plan-6-months', label: '6 tháng', months: 6, perMonth: MOCK_TRANSACTION_AMOUNT / 6, totalAmount: MOCK_TRANSACTION_AMOUNT },
    { id: 'plan-12-months', label: '12 tháng', months: 12, perMonth: MOCK_TRANSACTION_AMOUNT / 12, totalAmount: MOCK_TRANSACTION_AMOUNT },
  ];

  // Hàm mô phỏng tạo lịch trả góp
  const generateInstallmentSchedule = (months: number, amount: number): InstallmentScheduleItem[] => {
    const schedule: InstallmentScheduleItem[] = [];
    const today = new Date();
    for (let i = 0; i < months; i++) {
      const dueDate = new Date(today);
      dueDate.setMonth(today.getMonth() + i + 1); // Kỳ đầu tiên sau 1 tháng
      schedule.push({
        month: i + 1,
        amount: i === months - 1 ? amount - (Math.floor(amount / months) * (months - 1)) : Math.floor(amount / months), // Làm tròn kỳ cuối
        dueDate: dueDate.toISOString().split('T')[0],
      });
    }
    return schedule;
  };

  async function checkEligibility() {
    setCurrentStep(1); // Chuyển sang bước kiểm tra
    setChecking(true);
    setError(null);
    setEligible(null);

    // Sử dụng API thật của bạn
    const res = await fetch('/api/eligibility', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ userId: 'eligibleUser' })
    });
    const data = await res.json();
    
    // Giả lập chậm 2 giây để thấy hiệu ứng loading
    await new Promise(resolve => setTimeout(resolve, 2000));

    setEligible(data.eligible);
    if (!data.eligible) {
      setError(data.reason || 'Rất tiếc, bạn chưa đủ điều kiện sử dụng PayLater vào lúc này.');
    } else {
      setCurrentStep(2); // Chuyển sang bước chọn gói nếu đủ điều kiện
    }
    setChecking(false);
  }

  async function confirmPayment() {
    if (!selectedPlan) return;

    setCurrentStep(3); // Chuyển sang bước xác nhận
    setChecking(true);
    setError(null);

    // Sử dụng API thật của bạn
    const res = await fetch('/api/initiate', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ userId: 'eligibleUser', planId: selectedPlan })
    });
    const data = await res.json();

    // Giả lập chậm 2 giây để thấy hiệu ứng loading
    await new Promise(resolve => setTimeout(resolve, 2000));

    if (res.ok && data.success) { // Giả định API trả về { success: true }
      const plan = MOCK_PLANS.find(p => p.id === selectedPlan);
      if (plan) {
        setInstallmentSchedule(generateInstallmentSchedule(plan.months, plan.totalAmount));
      }
      setCurrentStep(4); // Chuyển sang bước thành công
    } else {
      setError(data.message || 'Thanh toán thất bại. Vui lòng thử lại.');
      // Giữ ở bước 3 để hiển thị lỗi
    }
    setChecking(false);
  }

  const handleGoBack = () => {
    setError(null);
    if (currentStep === 1) { // Quay lại từ màn hình kiểm tra đủ điều kiện
        setCurrentStep(0);
        setEligible(null);
    } else if (currentStep === 2) { // Quay lại từ màn hình chọn gói
        setCurrentStep(0);
        setEligible(null);
    } else if (currentStep === 3 && !checking && error) { // Quay lại từ lỗi xác nhận
        setCurrentStep(2); // Về màn hình chọn gói để thử lại
        setError(null);
    } else {
        setCurrentStep(0);
        setEligible(null);
        setSelectedPlan(null);
        setInstallmentSchedule([]);
    }
  };


  const selectedPlanDetails = MOCK_PLANS.find(p => p.id === selectedPlan);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-[--card] rounded-lg shadow-xl p-6 md:p-8">
        <div className="flex justify-center mb-6">
          <Image src="/skiliopay-logo.png" alt="SkilioPay Logo" width={150} height={50} priority />
        </div>
        <h1 className="text-3xl font-bold text-center text-[--skiliopay-dark-teal] mb-8">
          Thanh toán với SkilioPay
        </h1>

        {/* --- Step 0: Initial Checkout/Product Page (Entry Point) --- */}
        {currentStep === 0 && (
          <Card className="border-[--skiliopay-emerald] shadow-lg">
            <CardHeader>
              <CardTitle className="text-[--skiliopay-teal] text-center">Đơn hàng của bạn</CardTitle>
              <CardDescription className="text-center">Tổng số tiền: {MOCK_TRANSACTION_AMOUNT.toLocaleString()} ₫</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-lg text-foreground mb-4 text-center">
                Bạn đang mua sản phẩm với giá {MOCK_TRANSACTION_AMOUNT.toLocaleString()} ₫. Chọn phương thức thanh toán.
              </p>
              <Button
                onClick={checkEligibility}
                className="w-full bg-[--skiliopay-emerald] hover:bg-[--skiliopay-teal] text-white py-3 text-lg font-semibold"
              >
                Thanh toán bằng SkilioPay Later
              </Button>
              <Button variant="outline" className="mt-4 w-full text-[--skiliopay-dark-teal] border-[--skiliopay-teal] hover:bg-[--skiliopay-seafoam]/10">
                Chọn phương thức khác
              </Button>
            </CardContent>
          </Card>
        )}

        {/* --- Step 1: Checking Eligibility / Eligibility Result --- */}
        {currentStep === 1 && (
          <Card className={`text-center ${eligible === false ? 'border-destructive' : 'border-[--skiliopay-emerald]'} shadow-lg`}>
            <CardHeader>
              <CardTitle className="text-[--skiliopay-teal]">
                {checking ? 'Đang kiểm tra điều kiện...' : eligible === false ? 'Không đủ điều kiện' : ''}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center min-h-[150px]">
              {checking && <Loader2 className="h-10 w-10 animate-spin text-[--skiliopay-emerald]" />}
              {eligible === false && (
                <>
                  <XCircle className="h-10 w-10 text-[--destructive] mb-4" />
                  <p className="text-[--destructive] mb-4">{error}</p>
                  <Button onClick={handleGoBack} variant="outline" className="mt-4 text-[--skiliopay-dark-teal] border-[--skiliopay-teal] hover:bg-[--skiliopay-seafoam]/10">
                    Quay lại
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* --- Step 2: Plan Selection --- */}
        {currentStep === 2 && eligible && (
          <Card className="border-[--skiliopay-emerald] shadow-lg">
            <CardHeader>
              <CardTitle className="text-[--skiliopay-teal] text-center">Chọn gói trả góp</CardTitle>
              <CardDescription className="text-center">Số tiền đơn hàng: {MOCK_TRANSACTION_AMOUNT.toLocaleString()} ₫</CardDescription>
            </CardHeader>
            <CardContent>
              <RadioGroup onValueChange={setSelectedPlan} value={selectedPlan || ''} className="space-y-3">
                {MOCK_PLANS.map((plan) => (
                  <div key={plan.id} className="flex items-center p-3 border border-[--skiliopay-emerald] rounded-lg cursor-pointer hover:bg-[--skiliopay-lime-green]/20 transition-colors duration-200">
                    <RadioGroupItem value={plan.id} id={plan.id} className="text-[--skiliopay-seafoam] border-[--skiliopay-teal]" />
                    <Label htmlFor={plan.id} className="ml-3 flex-grow cursor-pointer">
                      <span className="font-semibold text-[--skiliopay-dark-teal]">{plan.label}</span>
                      <span className="ml-auto text-[--skiliopay-teal] block sm:inline-block sm:ml-2">
                        - {plan.perMonth.toLocaleString()} ₫ / tháng (0% lãi)
                      </span>
                    </Label>
                  </div>
                ))}
              </RadioGroup>

              {selectedPlanDetails && (
                <div className="mt-6 p-4 rounded-md bg-[--skiliopay-lime-green]/10 border border-[--skiliopay-lime-green]">
                  <h3 className="font-bold text-[--skiliopay-teal] mb-2">Chi tiết gói đã chọn:</h3>
                  <p className="text-[--foreground]">
                    <span className="font-semibold">Tổng số tiền:</span>{' '}
                    {selectedPlanDetails.totalAmount.toLocaleString()} ₫
                  </p>
                  <p className="text-[--foreground]">
                    <span className="font-semibold">Số kỳ trả góp:</span>{' '}
                    {selectedPlanDetails.months} tháng
                  </p>
                  <p className="text-[--foreground] text-sm mt-2">
                    Lưu ý: Các khoản trả góp sẽ được tự động khấu trừ vào phương thức thanh toán đã liên kết của bạn.
                  </p>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex justify-between">
              <Button onClick={handleGoBack} variant="outline" className="text-[--skiliopay-dark-teal] border-[--skiliopay-teal] hover:bg-[--skiliopay-seafoam]/10">
                Quay lại
              </Button>
              <Button
                onClick={confirmPayment}
                disabled={!selectedPlan}
                className={`bg-[--skiliopay-emerald] hover:bg-[--skiliopay-teal] text-white py-3 font-semibold ${
                  !selectedPlan && 'opacity-50 cursor-not-allowed'
                }`}
              >
                Xác nhận thanh toán PayLater
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* --- Step 3: Confirming Payment / Transaction Error --- */}
        {currentStep === 3 && (
          <Card className={`text-center ${error ? 'border-destructive' : 'border-[--skiliopay-emerald]'} shadow-lg`}>
            <CardHeader>
              <CardTitle className="text-[--skiliopay-teal]">
                {checking ? 'Đang xử lý giao dịch...' : 'Thanh toán thất bại'}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center min-h-[150px]">
              {checking && <Loader2 className="h-10 w-10 animate-spin text-[--skiliopay-emerald]" />}
              {error && !checking && (
                <>
                  <XCircle className="h-10 w-10 text-[--destructive] mb-4" />
                  <p className="text-[--destructive] mb-4">{error}</p>
                  <div className="flex gap-2">
                    <Button onClick={confirmPayment} className="bg-[--skiliopay-emerald] hover:bg-[--skiliopay-teal] text-white">
                      Thử lại
                    </Button>
                    <Button onClick={handleGoBack} variant="outline" className="text-[--skiliopay-dark-teal] border-[--skiliopay-teal] hover:bg-[--skiliopay-seafoam]/10">
                      Hủy
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* --- Step 4: Payment Successful --- */}
        {currentStep === 4 && installmentSchedule.length > 0 && (
          <Card className="border-[--skiliopay-emerald] shadow-lg">
            <CardHeader>
              <CardTitle className="text-[--skiliopay-teal] text-center">Giao dịch PayLater thành công!</CardTitle>
              <CardDescription className="text-center">Mã giao dịch: PL-{Date.now().toString().slice(-6)}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex justify-center mb-4">
                <CheckCircle2 className="h-12 w-12 text-[--skiliopay-lime-green]" />
              </div>
              <p className="text-lg text-center mb-4 text-[--foreground]">
                Bạn đã thanh toán thành công {MOCK_TRANSACTION_AMOUNT.toLocaleString()} ₫ bằng PayLater.
              </p>
              <h3 className="font-bold text-[--skiliopay-teal] mb-2">Lịch trả góp của bạn:</h3>
              <ul className="space-y-2">
                {installmentSchedule.map((item, index) => (
                  <li key={index} className="flex justify-between items-center p-2 bg-[--skiliopay-lime-green]/10 rounded-md text-[--foreground]">
                    <span>
                      <span className="font-semibold">Kỳ {item.month}:</span> {item.amount.toLocaleString()} ₫
                    </span>
                    <span className="text-sm text-gray-600">Đến hạn: {item.dueDate}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter className="flex justify-center mt-4">
              <Button onClick={handleGoBack} className="bg-[--skiliopay-dark-teal] hover:bg-[--skiliopay-teal] text-white py-3 font-semibold">
                Quản lý giao dịch PayLater
              </Button>
            </CardFooter>
          </Card>
        )}

        {/* --- Global Error Dialog (for unhandled or general errors) --- */}
        <Dialog open={!!error && !checking && currentStep !== 1 && currentStep !== 3} onOpenChange={(isOpen) => !isOpen && setError(null)}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="text-[--destructive]">Lỗi</DialogTitle>
                    <DialogDescription className="text-[--foreground]">
                        {error || "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại."}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button onClick={() => setError(null)} className="bg-[--skiliopay-emerald] hover:bg-[--skiliopay-teal] text-white">Đóng</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}