import { definePlugin, Field, TextField } from 'millennium';
import { useEffect, useState } from 'react';

type Settings = { iva: number; extra: number; rate: number };

const NumberSetting = ({ label, description, settingKey, value }: { label: string; description: string; settingKey: keyof Settings; value: number }) => {
	const [text, setText] = useState(String(value));
	const [status, setStatus] = useState('');

	useEffect(() => setText(String(value)), [value]);

	const save = async (newValue: string) => {
		setText(newValue);
		const ok = await backend.setSetting(settingKey, newValue);
		setStatus(ok ? 'Guardado' : 'Valor inválido');
	};

	return (
		<Field label={label} description={`${description}${status ? ` · ${status}` : ''}`} bottomSeparator="standard">
			<TextField value={text} mustBeNumeric onChange={(e) => save(e.target.value)} />
		</Field>
	);
};

const SettingsContent = () => {
	const [settings, setSettings] = useState<Settings | null>(null);

	useEffect(() => {
		backend.getSettings().then((v: unknown) => setSettings((typeof v === 'string' ? JSON.parse(v) : v) as Settings));
	}, []);

	if (!settings) return <Field label="Cargando…" />;

	return (
		<>
			<NumberSetting label="IVA (%)" description="IVA a servicios digitales. Hoy es 21%." settingKey="iva" value={settings.iva} />
			<NumberSetting
				label="Ingresos Brutos (%)"
				description="Se muestra en un renglón aparte, más chico. 2% en CABA y Provincia de Buenos Aires; 0 para ocultarlo."
				settingKey="extra"
				value={settings.extra}
			/>
			<NumberSetting
				label="Cotización manual"
				description="Dejalo en 0 para usar el dólar oficial automático (dolarapi.com). Los cambios se ven al recargar la tienda."
				settingKey="rate"
				value={settings.rate}
			/>
		</>
	);
};

export default definePlugin(() => ({
	title: 'Total de Deseados',
	icon: <span style={{ fontWeight: 'bold', marginRight: 5 }}>$</span>,
	content: <SettingsContent />,
}));
