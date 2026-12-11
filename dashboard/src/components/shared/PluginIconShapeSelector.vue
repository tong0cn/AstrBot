<template>
    <div class="plugin-icon-shape">
        <h5 class="plugin-icon-shape__title">{{ tm('pluginIconShape.label') }}</h5>
        <v-radio-group class="mt-2" :model-value="modelValue" hide-details="true"
            @update:model-value="onSelectionChange">
            <v-radio v-for="option in shapeOptions" :key="option.value" :value="option.value" color="primary">
                <template v-slot:label>
                    <div class="plugin-icon-shape__option-label">
                        <span class="plugin-icon-shape__name">{{ tm(`pluginIconShape.options.${option.value}`) }}</span>
                        <span class="plugin-icon-shape__preview" aria-hidden="true"
                            :style="{ borderRadius: option.radius }" />
                    </div>
                </template>
            </v-radio>
            <v-radio value="custom" color="primary">
                <template v-slot:label>
                    <div class="plugin-icon-shape__option-label">
                        <span class="plugin-icon-shape__name">{{ tm('pluginIconShape.options.custom') }}</span>
                        <v-text-field class="plugin-icon-shape__input" :model-value="radiusPercentInput" type="number"
                            min="0" step="1" inputmode="numeric" suffix="%" density="compact"
                            variant="outlined" hide-details="true" :aria-label="tm('pluginIconShape.radiusLabel')"
                            @update:model-value="onRadiusInput" @keydown="onRadiusKeydown"
                            @paste="onRadiusPaste" @blur="commitRadiusInput" />
                        <span class="plugin-icon-shape__preview" aria-hidden="true"
                            :style="{ borderRadius: customPreviewRadius }" />
                    </div>
                </template>
            </v-radio>
        </v-radio-group>
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
    DEFAULT_PLUGIN_ICON_RADIUS_PERCENT,
    DEFAULT_PLUGIN_ICON_SHAPE,
    ROUNDED_PLUGIN_ICON_RADIUS_PERCENT,
    normalizePluginIconRadiusPercent,
    normalizePluginIconShape,
} from '@/utils/pluginIconShape';
import { useModuleI18n } from '@/i18n/composables';

const props = defineProps({
    modelValue: {
        type: String,
        default: DEFAULT_PLUGIN_ICON_SHAPE,
    },
    customRadius: {
        type: Number,
        default: DEFAULT_PLUGIN_ICON_RADIUS_PERCENT,
    },
});
const emit = defineEmits(['change']);

const { tm } = useModuleI18n('features/settings');

const shapeOptions = [
    { value: 'square', radius: '0%' },
    { value: 'circle', radius: '50%' },
    { value: 'rounded', radius: `${ROUNDED_PLUGIN_ICON_RADIUS_PERCENT}%` },
];

// The typed value is kept locally so an intermediate or empty field does not
// bounce back to the saved radius mid-edit.
const radiusPercentInput = ref(String(props.customRadius));

const customPreviewRadius = computed(
    () => `${normalizePluginIconRadiusPercent(props.customRadius)}%`,
);

watch(
    () => props.customRadius,
    (value) => {
        if (normalizePluginIconRadiusPercent(radiusPercentInput.value) !== value) {
            radiusPercentInput.value = String(value);
        }
    },
);

const emitChange = (shape: string, radius: number) => {
    emit('change', { shape, radius });
};

const onSelectionChange = (value: unknown) => {
    const shape = normalizePluginIconShape(value);
    if (shape === props.modelValue) return;
    // Picking the custom option applies the percentage already typed into the box.
    const typed = radiusPercentInput.value.replace(/\D/g, '');
    const radius = typed === ''
        ? normalizePluginIconRadiusPercent(props.customRadius)
        : normalizePluginIconRadiusPercent(typed);
    if (shape === 'custom') {
        radiusPercentInput.value = String(radius);
    }
    emitChange(shape, radius);
};

const onRadiusInput = (value: unknown) => {
    // Mirror the text only: trimming, validation and persistence happen on blur.
    radiusPercentInput.value = value === null || value === undefined ? '' : String(value);
};

// A number input still accepts "e", "+", "-" and ".": block them before they land.
const onRadiusKeydown = (event: KeyboardEvent) => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.length === 1 && !/\d/.test(event.key)) {
        event.preventDefault();
    }
};

// Pasted text is reduced to its digits instead of being rejected outright.
const onRadiusPaste = (event: ClipboardEvent) => {
    event.preventDefault();
    const digits = String(event.clipboardData?.getData('text') || '').replace(/\D/g, '');
    if (!digits) return;
    onRadiusInput(digits);
};

const commitRadiusInput = () => {
    const digits = radiusPercentInput.value.replace(/\D/g, '');
    const percent = digits === ''
        ? normalizePluginIconRadiusPercent(props.customRadius)
        : normalizePluginIconRadiusPercent(digits);
    radiusPercentInput.value = String(percent);
    if (percent === normalizePluginIconRadiusPercent(props.customRadius)) return;
    // A committed percentage means the custom shape is what the user wants.
    emitChange('custom', percent);
};
</script>

<style scoped>
.plugin-icon-shape {
    width: 100%;
    min-width: 0;
}

.plugin-icon-shape__title {
    margin: 0;
    color: rgb(var(--v-theme-on-surface));
    font-size: 0.88rem;
    font-weight: 700;
    line-height: 1.4;
}

.plugin-icon-shape :deep(.v-label) {
    min-width: 0;
    font-size: 0.875rem;
    line-height: 1.35;
    white-space: normal;
}

.plugin-icon-shape__option-label {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    min-width: 0;
    max-width: 100%;
}

/* Preview swatch: the same radius the plugin icons receive. */
.plugin-icon-shape__preview {
    flex: 0 0 auto;
    width: 20px;
    height: 20px;
    border: 1px solid rgba(var(--v-theme-on-surface), 0.16);
    background: linear-gradient(135deg, rgba(var(--v-theme-primary), 0.34), rgba(var(--v-theme-primary), 0.14));
}

.plugin-icon-shape__name {
    font-weight: 600;
}

.plugin-icon-shape__input {
    flex: 0 0 auto;
    width: 112px;
}
</style>
