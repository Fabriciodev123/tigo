import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Contrato, Cliente } from '../types/database';
import { Plus, Search, Edit2, Trash2, X, Wifi } from 'lucide-react';

const PLANES_COMERCIALES = [
  "30 Mbps - HFC",
  "50 Mbps - HFC",
  "100 Mbps - Fibra",
  "200 Mbps - Fibra",
  "Dúo 60 Mbps + TV"
];

export default function ContratosView() {
  const [contratos, setContratos] = useState<(Contrato & { cliente?: Cliente })[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingContrato, setEditingContrato] = useState<Contrato | null>(null);

  const [formData, setFormData] = useState({
    id_cliente: '',
    plan_internet: PLANES_COMERCIALES[0], 
    monto_mensual: '',
    fecha_inicio: new Date().toISOString().split('T')[0],
    estado: 'Vigente' as 'Vigente' | 'Suspendido' | 'Cancelado',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [contratosRes, clientesRes] = await Promise.all([
        supabase.from('contratos').select('*').order('fecha_inicio', { ascending: false }),
        supabase.from('clientes').select('*'),
      ]);

      if (contratosRes.error) throw contratosRes.error;
      if (clientesRes.error) throw clientesRes.error;

      const contratosConClientes = contratosRes.data.map((cont) => ({
        ...cont,
        cliente: clientesRes.data.find((c) => c.id === cont.id_cliente),
      }));

      setContratos(contratosConClientes);
      setClientes(clientesRes.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dataToSend = {
        ...formData,
        monto_mensual: parseFloat(formData.monto_mensual)
      };

      if (editingContrato) {
        const { error } = await supabase
          .from('contratos')
          .update(dataToSend)
          .eq('id', editingContrato.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('contratos').insert(dataToSend);
        if (error) throw error;
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving contrato:', error);
      alert('Error al guardar. Verifica los datos.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('¿Está seguro de eliminar este contrato?')) return;
    try {
      const { error } = await supabase.from('contratos').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting contrato:', error);
    }
  };

  const openEditModal = (contrato: Contrato) => {
    setEditingContrato(contrato);
    setFormData({
      id_cliente: contrato.id_cliente,
      plan_internet: contrato.plan_internet,
      monto_mensual: contrato.monto_mensual.toString(),
      fecha_inicio: contrato.fecha_inicio,
      estado: contrato.estado,
    });
    setShowModal(true);
  };

  const resetForm = () => {
    setFormData({
      id_cliente: '',
      plan_internet: PLANES_COMERCIALES[0],
      monto_mensual: '',
      fecha_inicio: new Date().toISOString().split('T')[0],
      estado: 'Vigente',
    });
    setEditingContrato(null);
  };

  const handlePlanChange = (nuevoPlan: string) => {
    let precioSugerido = '';
    if (nuevoPlan.includes('30 Mbps')) precioSugerido = '69.90';
    else if (nuevoPlan.includes('50 Mbps')) precioSugerido = '79.90';
    else if (nuevoPlan.includes('100 Mbps')) precioSugerido = '99.90';
    else if (nuevoPlan.includes('200 Mbps')) precioSugerido = '129.90';
    else if (nuevoPlan.includes('Dúo')) precioSugerido = '89.90';

    setFormData(prev => ({ 
      ...prev, 
      plan_internet: nuevoPlan,
      monto_mensual: precioSugerido 
    }));
  };

  const filteredContratos = contratos.filter((cont) =>
    (cont.cliente &&
      `${cont.cliente.nombres} ${cont.cliente.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase())) ||
    cont.plan_internet.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'Vigente': return 'bg-green-100 text-green-800';
      case 'Suspendido': return 'bg-yellow-100 text-yellow-800';
      case 'Cancelado': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8">Cargando contratos...</div>;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Gestión de Contratos</h1>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700"
        >
          <Plus className="w-5 h-5" /> Nuevo Contrato
        </button>
      </div>

      <div className="mb-6 relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <input
          type="text"
          placeholder="Buscar por cliente o plan..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
        />
      </div>

      <div className="grid gap-4">
        {filteredContratos.map((contrato) => (
          <div key={contrato.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="text-lg font-semibold text-gray-900">
                    {contrato.cliente ? `${contrato.cliente.nombres} ${contrato.cliente.apellidos}` : 'Cliente Desconocido'}
                  </h3>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getEstadoColor(contrato.estado)}`}>
                    {contrato.estado}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <Wifi className="w-4 h-4 text-blue-500" />
                    <span className="font-medium">Plan:</span> {contrato.plan_internet}
                  </p>
                  <p><span className="font-medium">Inicio:</span> {new Date(contrato.fecha_inicio).toLocaleDateString()}</p>
                  <p><span className="font-medium">Mensualidad:</span> S/ {contrato.monto_mensual}</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openEditModal(contrato)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg">
                  <Edit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(contrato.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6">
            <h2 className="text-2xl font-bold mb-6">{editingContrato ? 'Editar' : 'Nuevo'} Contrato</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Cliente</label>
                <select
                  required
                  value={formData.id_cliente}
                  onChange={(e) => setFormData({ ...formData, id_cliente: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="">Seleccionar...</option>
                  {clientes.map(c => (
                    <option key={c.id} value={c.id}>{c.nombres} {c.apellidos} - {c.dni}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Plan de Internet</label>
                <select
                  required
                  value={formData.plan_internet}
                  onChange={(e) => handlePlanChange(e.target.value)}
                  className="w-full p-2 border rounded-lg"
                >
                  {PLANES_COMERCIALES.map(plan => (
                    <option key={plan} value={plan}>{plan}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Monto Mensual (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.monto_mensual}
                  onChange={(e) => setFormData({ ...formData, monto_mensual: e.target.value })}
                  className="w-full p-2 border rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fecha Inicio</label>
                  <input
                    type="date"
                    required
                    value={formData.fecha_inicio}
                    onChange={(e) => setFormData({ ...formData, fecha_inicio: e.target.value })}
                    className="w-full p-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Estado</label>
                  <select
                    value={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value as any })}
                    className="w-full p-2 border rounded-lg"
                  >
                    <option value="Vigente">Vigente</option>
                    <option value="Suspendido">Suspendido</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}