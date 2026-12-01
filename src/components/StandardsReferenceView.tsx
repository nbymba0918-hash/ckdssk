import React from 'react';
import {
  AlertCircle,
  BedDouble,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Droplets,
  HeartHandshake,
  HeartPulse,
  TrendingUp,
} from 'lucide-react';
import { UNIT_STANDARDS } from '../constants/standards';
import type { ClinicalUnit } from '../types/nursing';

const UNIT_STYLE: Record<
  ClinicalUnit,
  {
    icon: React.ComponentType<{ className?: string }>;
    iconBox: string;
    headerTint: string;
    accentText: string;
  }
> = {
  hemodialysis: {
    icon: Droplets,
    iconBox:
      'bg-teal-500/15 text-teal-700 eyecare:text-teal-800 dark:text-teal-300',
    headerTint:
      'bg-teal-50/70 eyecare:bg-teal-900/5 dark:bg-teal-950/30',
    accentText: 'text-teal-700 eyecare:text-teal-800 dark:text-teal-300',
  },
  psych_ipd: {
    icon: BedDouble,
    iconBox:
      'bg-blue-500/15 text-blue-700 eyecare:text-blue-800 dark:text-blue-300',
    headerTint:
      'bg-blue-50/70 eyecare:bg-blue-900/5 dark:bg-blue-950/30',
    accentText: 'text-blue-700 eyecare:text-blue-800 dark:text-blue-300',
  },
  psych_opd: {
    icon: HeartHandshake,
    iconBox:
      'bg-violet-500/15 text-violet-700 eyecare:text-violet-800 dark:text-violet-300',
    headerTint:
      'bg-violet-50/70 eyecare:bg-violet-900/5 dark:bg-violet-950/30',
    accentText: 'text-violet-700 eyecare:text-violet-800 dark:text-violet-300',
  },
};

export const StandardsReferenceView: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Formula Header */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-[#0B6E4F] dark:text-emerald-300 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-[#0B6E4F] dark:text-emerald-400">
              คู่มือมาตรฐานอ้างอิง · สภาการพยาบาลและกองการพยาบาล กระทรวงสาธารณสุข
            </p>
            <h1 className="mt-1 text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
              หลักการและค่ามาตรฐานชั่วโมงการพยาบาล (โรงพยาบาลสังขละบุรี)
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)] max-w-3xl leading-relaxed">
              การคำนวณผลิตภาพทางการพยาบาล (Nursing Productivity) เป็นการเปรียบเทียบระหว่าง
              ชั่วโมงการพยาบาลที่ผู้ป่วยต้องการจริง (Required Nursing Hours) กับ
              ชั่วโมงการทำงานจริงของบุคลากรพยาบาล (Actual Working Hours)
            </p>
          </div>
        </div>

        {/* 3-Step Formula Strip */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-emerald-50/60 eyecare:bg-emerald-900/10 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <HeartPulse className="w-4 h-4 shrink-0" />
              <span>ขั้นตอนที่ 1 · Required Hours</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              ชั่วโมงการพยาบาลที่ผู้ป่วยต้องการ
            </div>
            <p className="mt-2 text-xs font-mono-tabular text-[var(--text-secondary)] leading-relaxed">
              ∑ (จำนวนผู้ป่วยแต่ละระดับความรุนแรง × ค่ามาตรฐานชั่วโมงของระดับนั้น)
            </p>
          </div>

          <div className="p-4 bg-blue-50/60 eyecare:bg-blue-900/10 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/60 rounded-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-800 dark:text-blue-300">
              <Clock className="w-4 h-4 shrink-0" />
              <span>ขั้นตอนที่ 2 · Actual Hours</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              ชั่วโมงการทำงานจริงของบุคลากร
            </div>
            <p className="mt-2 text-xs font-mono-tabular text-[var(--text-secondary)] leading-relaxed">
              (บุคลากรที่ขึ้นปฏิบัติงานจริง × ชั่วโมง/เวร 7–8 ชม.) + ชั่วโมง OT (ไม่รวมวันลา)
            </p>
          </div>

          <div className="p-4 bg-violet-50/60 eyecare:bg-violet-900/10 dark:bg-violet-950/30 border border-violet-200/80 dark:border-violet-800/60 rounded-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-800 dark:text-violet-300">
              <Calculator className="w-4 h-4 shrink-0" />
              <span>ขั้นตอนที่ 3 · % Productivity</span>
            </div>
            <div className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
              ร้อยละผลิตภาพทางการพยาบาล
            </div>
            <p className="mt-2 text-xs font-mono-tabular text-[var(--text-secondary)] leading-relaxed">
              (Required Hours ÷ Actual Hours) × 100
            </p>
          </div>
        </div>

        {/* Interpretation Band Table */}
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <th className="py-2.5 pr-4 font-semibold">ช่วง % Productivity</th>
                <th className="py-2.5 px-4 font-semibold">ระดับการแปลผล</th>
                <th className="py-2.5 pl-4 font-semibold">ความหมายและการบริหารจัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              <tr>
                <td className="py-3 pr-4 font-mono-tabular font-semibold text-sky-700 dark:text-sky-300 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 shrink-0" />
                    น้อยกว่า 85%
                  </span>
                </td>
                <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                  อัตรากำลังเกินภาระงาน (Under-productivity / Overstaffing)
                </td>
                <td className="py-3 pl-4">
                  บุคลากรมีอัตรากำลังสูงกว่าภาระงาน ควรพิจารณาปรับเกลี่ยอัตรากำลังไปยังเวร/หน่วยที่มีภาระงานสูง
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-tabular font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    85% – 110% (หรือ 105%)
                  </span>
                </td>
                <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                  ระดับเหมาะสม (Optimal Productivity)
                </td>
                <td className="py-3 pl-4">
                  บุคลากรทำงานได้สมดุลกับภาระงานและมีความปลอดภัยทางการพยาบาลตามเกณฑ์มาตรฐาน
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-mono-tabular font-semibold text-rose-700 dark:text-rose-300 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    มากกว่า 110% (หรือ 115%)
                  </span>
                </td>
                <td className="py-3 px-4 font-medium text-[var(--text-primary)]">
                  ภาระงานล้นเกินอัตรากำลัง (Overload / Understaffing)
                </td>
                <td className="py-3 pl-4">
                  เสี่ยงต่อความคลาดเคลื่อนทางการพยาบาลและความเหนื่อยล้า ควรเสริมอัตรากำลังหรือจัด OT
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Unit Standard Tables */}
      {(Object.keys(UNIT_STANDARDS) as ClinicalUnit[]).map((unitKey) => {
        const spec = UNIT_STANDARDS[unitKey];
        const style = UNIT_STYLE[unitKey];
        const UnitIcon = style.icon;
        return (
          <section
            key={unitKey}
            className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl overflow-hidden"
          >
            <div className={`p-5 sm:p-6 border-b border-[var(--border-subtle)] ${style.headerTint} flex items-center gap-3.5`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.iconBox}`}>
                <UnitIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  {spec.nameTh}
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {spec.serviceTypeLabel} · {spec.metricCode} ({spec.metricDescription})
                </p>
              </div>
            </div>

            <div className="p-6 sm:p-8 pt-4 sm:pt-5">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                      <th className="py-2.5 pr-4 font-semibold w-1/3">
                        ประเภทผู้ป่วย / ระดับความซับซ้อน
                      </th>
                      <th className="py-2.5 px-4 font-semibold">ลักษณะอาการและหัตถการ</th>
                      <th className="py-2.5 pl-4 font-semibold text-right whitespace-nowrap">
                        ค่ามาตรฐาน
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {spec.categories.map((cat) => (
                      <tr key={cat.key}>
                        <td className="py-3.5 pr-4 font-medium text-[var(--text-primary)] align-top">
                          {cat.title}
                        </td>
                        <td className="py-3.5 px-4 text-[var(--text-secondary)] align-top leading-relaxed">
                          {cat.criteria}
                        </td>
                        <td className={`py-3.5 pl-4 text-right font-mono-tabular font-semibold align-top whitespace-nowrap ${style.accentText}`}>
                          {cat.minHours.toFixed(2)} – {cat.maxHours.toFixed(2)} {cat.unitLabel}
                          {cat.absoluteMaxHours
                            ? ` (สูงสุด ${cat.absoluteMaxHours.toFixed(2)})`
                            : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {spec.notes && (
                <p className="mt-4 pt-4 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
                  หมายเหตุ: {spec.notes}
                </p>
              )}
            </div>
          </section>
        );
      })}

      {/* Worked Case Example */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          ตัวอย่างการคำนวณจริง: หอผู้ป่วยในจิตเวช ขนาด 20 เตียง ใน 1 วัน (รวม 3 เวร: เช้า บ่าย ดึก)
        </h2>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2 text-[var(--text-secondary)]">
            <h3 className="font-semibold text-[var(--text-primary)]">
              ข้อมูลผู้ป่วย (รวม 18 ราย)
            </h3>
            <ul className="space-y-1.5 font-mono-tabular text-xs sm:text-sm">
              <li>• ประเภทที่ 1 จำนวน 4 ราย × 2.0 ชม. = 8.0 ชม.</li>
              <li>• ประเภทที่ 2 จำนวน 8 ราย × 3.0 ชม. = 24.0 ชม.</li>
              <li>• ประเภทที่ 3 จำนวน 5 ราย × 5.0 ชม. = 25.0 ชม.</li>
              <li>• ประเภทที่ 4 จำนวน 1 ราย × 8.0 ชม. = 8.0 ชม.</li>
            </ul>
            <div className="pt-2 border-t border-[var(--border-subtle)] font-semibold text-[#0B6E4F] dark:text-emerald-400 font-mono-tabular">
              รวม Required Hours = 65.0 ชั่วโมง
            </div>
          </div>

          <div className="space-y-2 text-[var(--text-secondary)]">
            <h3 className="font-semibold text-[var(--text-primary)]">
              ข้อมูลอัตรากำลังจริง (เวรละ 8 ชั่วโมง)
            </h3>
            <ul className="space-y-1.5 font-mono-tabular text-xs sm:text-sm">
              <li>• เวรเช้า: RN 2 คน + NA 1 คน = 3 คน</li>
              <li>• เวรบ่าย: RN 2 คน + NA 1 คน = 3 คน</li>
              <li>• เวรดึก: RN 1 คน + NA 1 คน = 2 คน</li>
              <li>• รวมคนขึ้นปฏิบัติงาน = 8 คน/เวร × 8 ชม. = 64.0 ชม.</li>
            </ul>
            <div className="pt-2 border-t border-[var(--border-subtle)] font-semibold text-[var(--text-primary)] font-mono-tabular">
              % Productivity = (65.0 ÷ 64.0) × 100 = 101.56% (เกณฑ์เหมาะสม 85%–110%)
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
