import React from 'react';
import AppShell from '../components/AppShell';
import ClientSection from '../components/ClientSection';
import { GradientButton } from '../components/ui';

export default function ClientsScreen({ navigation }) {
  return (
    <AppShell
      title="Clients 👥"
      subtitle="Find by name, ID card or passport"
      headerRight={<GradientButton title="Add" emoji="➕" small onPress={() => navigation.navigate('ClientForm', { id: undefined })} />}
    >
      <ClientSection title="All Clients" limit={200} />
    </AppShell>
  );
}
