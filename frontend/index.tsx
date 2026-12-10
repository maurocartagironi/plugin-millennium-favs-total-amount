import { definePlugin, Field } from 'millennium';

const SettingsContent = () => (
	<Field
		label="Wishlist Total"
		description="Open your wishlist in the Steam store to see how much it would cost to buy everything. No settings needed."
	/>
);

export default definePlugin(() => ({
	title: 'Wishlist Total',
	icon: <span style={{ fontWeight: 'bold', marginRight: 5 }}>Σ</span>,
	content: <SettingsContent />,
}));
