import { useState } from "react";
import { X, Save, Tag } from "lucide-react";

import { EndDateSection } from "./EndDateSection";
import { TypeToggle } from "./TypeToggle";
import { FrequencySelector } from "./FrequencySelector";
import { StartInput } from "./StartSlider";
import { CategorySelect } from "./CategorySelect";
import { useCashflowForm } from "@/ui/hooks/useCashflowForm";
import type { CashflowEditData, CashflowFormData } from "@/ui/hooks/useCashflowForm";
import { Button } from "@/ui/primitives/Button";
import { Input } from "@/ui/primitives/Input";


interface AddCashflowModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: CashflowFormData) => void;
    onUpdate?: (data: CashflowEditData) => void;
    initialData?: CashflowEditData;
}

/**
 * Se monta solo cuando está abierto y con una `key` por ítem: cada apertura
 * arranca el formulario limpio con los datos correctos.
 */
export const AddCashflowModal = ({ isOpen, initialData, ...rest }: AddCashflowModalProps) => {
    if (!isOpen) return null;
    return (
        <CashflowModalContent
            key={initialData?.id ?? "new"}
            initialData={initialData}
            {...rest}
        />
    );
};

const CashflowModalContent = ({
    onClose,
    onSave,
    onUpdate,
    initialData,
}: Omit<AddCashflowModalProps, "isOpen">) => {
    const [categoryOpen, setCategoryOpen] = useState(false);

    const {
        isEditMode,
        type,
        concept,
        setConcept,
        amount,
        setAmount,
        frequency,
        startsInMonths,
        setStartsInMonths,
        hasEndDate,
        setHasEndDate,
        endsInMonths,
        setEndsInMonths,
        errors,
        currencySymbol,
        filteredCategories,
        effectiveCategoryId,
        originalFrequency,
        isFormReady,
        handleTypeChange,
        handleFrequencyChange,
        handleCategorySelect,
        handleBlur,
        clearError,
        handleClose,
        handleSave,
    } = useCashflowForm({ initialData, onSave, onUpdate, onClose });

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />

            <div className="relative bg-card text-card-foreground rounded-3xl shadow-xl border border-border w-full max-w-md mx-4 overflow-hidden animate-in fade-in zoom-in-95 flex flex-col max-h-[calc(100dvh-2rem)]">

                {/* Header */}
                <div className="flex items-center justify-between px-6 pt-6 pb-2 shrink-0">
                    <h2 className="text-lg font-medium leading-none tracking-tight">
                        {isEditMode ? "Editar ítem" : "Nuevo ítem"}
                    </h2>
                    <Button
                        intent="ghost"
                        size="icon"
                        onClick={handleClose}
                        aria-label="Cerrar"
                    >
                        <X size={16} />
                    </Button>
                </div>

                {/* Body */}
                <div className="px-6 py-4 space-y-5 overflow-y-auto">

                    <TypeToggle type={type} onChange={handleTypeChange} />

                    {/* Concepto */}
                    <div>
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2 block">
                            Concepto
                        </label>
                        <div className="relative">
                            <Tag size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="text"
                                placeholder="Ej: Salario, Alquiler..."
                                value={concept}
                                onChange={(e) => { setConcept(e.target.value); clearError("concept"); }}
                                onBlur={() => handleBlur("concept")}
                                error={!!errors.concept}
                                className="pl-10"
                            />
                        </div>
                        {errors.concept && (
                            <p className="text-xs text-destructive mt-1.5 font-medium">{errors.concept}</p>
                        )}
                    </div>

                    {/* Cantidad */}
                    <div>
                        <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-2 block">
                            Cantidad
                        </label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                {currencySymbol}
                            </span>
                            <Input
                                type="number"
                                min="0.01"
                                step="0.01"
                                placeholder="0.00"
                                value={amount}
                                onChange={(e) => { setAmount(e.target.value); clearError("amount"); }}
                                onBlur={() => handleBlur("amount")}
                                error={!!errors.amount}
                                className="pl-10"
                            />
                        </div>
                        {errors.amount && (
                            <p className="text-xs text-destructive mt-1.5 font-medium">{errors.amount}</p>
                        )}
                    </div>

                    {/* Categoría */}
                    <CategorySelect
                        categories={filteredCategories}
                        selectedId={effectiveCategoryId}
                        error={errors.category}
                        onSelect={handleCategorySelect}
                        onBlur={() => handleBlur("category")}
                        open={categoryOpen}
                        onOpenChange={setCategoryOpen}
                    />

                    <div className="flex flex-col gap-2">
                        <FrequencySelector value={frequency} onChange={handleFrequencyChange} />
                        {isEditMode && originalFrequency && frequency !== originalFrequency && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1.5">
                                <span>⚠</span>
                                Cambiar la frecuencia afectará a la proyección completa de este ítem.
                            </p>
                        )}
                    </div>

                    {!isEditMode && (
                        <>
                            <StartInput value={startsInMonths} onChange={setStartsInMonths} />
                            {frequency !== "once" && (
                                <EndDateSection
                                    hasEndDate={hasEndDate}
                                    endsInMonths={endsInMonths}
                                    startsInMonths={startsInMonths}
                                    onToggle={setHasEndDate}
                                    onChange={setEndsInMonths}
                                />
                            )}
                        </>
                    )}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/30 shrink-0">
                    <Button
                        intent="secondary"
                        onClick={handleClose}
                    >
                        Cancelar
                    </Button>
                    <Button
                        onClick={handleSave}
                        disabled={!isFormReady}
                    >
                        <Save size={16} />
                        {isEditMode ? "Guardar cambios" : "Guardar"}
                    </Button>
                </div>

            </div>
        </div>
    );
};