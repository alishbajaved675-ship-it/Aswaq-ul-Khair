import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Box, Footprints, Package, Plus, ShieldCheck, Shirt, ShoppingBasket, Trash2, Truck, X } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { todayIso } from '../../utils/validation';
import PhoneInput from '../../components/PhoneInput';
import './donor.css';

const categories = [
  { name:'Ration', label:'Food & Ration', description:'Oil, flour, rice, pulses and sealed food', icon:ShoppingBasket, tone:'amber' },
  { name:'Clothing', label:'Clothing', description:'New or good-condition garments', icon:Shirt, tone:'blue' },
  { name:'Footwear', label:'Footwear', description:'Shoes, sandals and school footwear', icon:Footprints, tone:'teal' },
  { name:'Household', label:'Household Essentials', description:'Blankets, bedding and useful supplies', icon:Package, tone:'emerald' },
  { name:'Other', label:'Other Items', description:'Other useful approved goods', icon:Box, tone:'rose' },
];
const templates = {
  Ration:{ name:'Cooking Oil', quantity:1, unit:'Litre', itemCondition:'Sealed' },
  Clothing:{ name:'Clothes', quantity:1, unit:'Piece', itemCondition:'New' },
  Footwear:{ name:'Shoes', quantity:1, unit:'Pair', itemCondition:'New' },
  Household:{ name:'Blanket', quantity:1, unit:'Piece', itemCondition:'New' },
  Other:{ name:'', quantity:1, unit:'Piece', itemCondition:'New' },
};

export default function InKindDonations() {
  const { inKindDonations, addInKindDonation } = useData();
  const { showToast } = useToast();
  const [category,setCategory] = useState('Ration');
  const [items,setItems] = useState([{ ...templates.Ration }]);
  const [contact,setContact] = useState({ phone:'',pickupAddress:'',preferredDate:todayIso(),notes:'' });
  const [saving,setSaving] = useState(false);
  const [formOpen,setFormOpen] = useState(false);
  const selectedCategory = categories.find((option) => option.name === category) || categories[0];
  const SelectedIcon = selectedCategory.icon;
  useEffect(() => {
    if (!formOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape' && !saving) setFormOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', closeOnEscape); document.body.style.overflow = previousOverflow; };
  }, [formOpen, saving]);

  const chooseCategory=(value) => {
    setCategory(value);
    setItems([{ ...templates[value] }]);
    setContact({ phone:'',pickupAddress:'',preferredDate:todayIso(),notes:'' });
    setFormOpen(true);
  };
  const closeForm=() => { if (!saving) setFormOpen(false); };
  const updateItem=(index,field,value) => setItems((previous) => previous.map((item,itemIndex) => itemIndex===index ? { ...item,[field]:value } : item));
  const addItem=() => setItems((previous) => [...previous,{ ...templates[category],name:category==='Ration'?'Flour':'' }]);
  const removeItem=(index) => setItems((previous) => previous.filter((_,itemIndex) => itemIndex!==index));

  const submit=async(event) => {
    event.preventDefault(); setSaving(true);
    try {
      await addInKindDonation({ category,...contact,items:items.map((item) => ({ ...item,quantity:Number(item.quantity),itemCondition:category==='Ration'?'Sealed':item.itemCondition })) });
      showToast('Goods donation scheduled. The collection team will contact you.', 'success');
      setFormOpen(false);
      setItems([{ ...templates[category] }]);
      setContact({ phone:'',pickupAddress:'',preferredDate:todayIso(),notes:'' });
    } catch(error) { showToast(error.message || 'Unable to record the donation.','error'); }
    finally { setSaving(false); }
  };

  return <div className="donor-page">
    <header className="donor-page-header">
      <div><span className="donor-eyebrow"><Package size={16} /> Donate goods</span><h1>Give useful essentials</h1><p>Choose a category, add exact quantities and arrange a collection.</p></div>
      <div className="donor-header-note"><ShieldCheck size={18} /><span>Food must be sealed; all other items must be clean and usable.</span></div>
    </header>

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Select a donation category</h2><p>Click a category to enter donation and collection details.</p></div></div>
      <div className="donor-goods-grid">{categories.map((option) => { const Icon=option.icon; return <button key={option.name} type="button" className={`donor-goods-category tone-${option.tone}`} onClick={() => chooseCategory(option.name)}><span className="donor-program-icon"><Icon size={25} /></span><div><h3>{option.label}</h3><p>{option.description}</p><strong>Add donation details</strong></div></button>; })}</div>
    </section>

    {formOpen && createPortal(<div className="donor-modal-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
      <section className="donor-modal" role="dialog" aria-modal="true" aria-labelledby="goods-dialog-title">
        <header className="donor-modal-header">
          <div className="donor-modal-title"><span className="donor-program-icon"><SelectedIcon size={23} /></span><div><span className="donor-eyebrow">Goods donation</span><h2 id="goods-dialog-title">{selectedCategory.label}</h2><p>Add exact quantities, then provide collection details.</p></div></div>
          <button type="button" className="donor-modal-close" onClick={closeForm} aria-label="Close donation form"><X size={20} /></button>
        </header>

        <form onSubmit={submit}>
          <div className="donor-modal-body">
            <div className="donor-modal-section">
              <div className="donor-modal-section-heading"><div><h3>Items being donated</h3><p>Add each item separately for accurate collection records.</p></div><button type="button" className="btn btn-glass" onClick={addItem}><Plus size={17} /> Add item</button></div>
              <div className="donor-modal-items">{items.map((item,index) => <div key={index} className="donor-modal-item">
                <div className="donor-field donor-item-name"><label htmlFor={`item-name-${index}`}>Item name</label><input id={`item-name-${index}`} className="input-field" required minLength="2" maxLength="120" placeholder={category==='Ration'?'e.g. Flour, Oil or Rice':'Describe the item'} value={item.name} onChange={(event) => updateItem(index,'name',event.target.value)} /></div>
                <div className="donor-field"><label htmlFor={`quantity-${index}`}>Quantity</label><input id={`quantity-${index}`} type="number" min=".1" max="100000" step=".1" className="input-field" required value={item.quantity} onChange={(event) => updateItem(index,'quantity',event.target.value)} /></div>
                <div className="donor-field"><label htmlFor={`unit-${index}`}>Unit</label><select id={`unit-${index}`} className="input-field" value={item.unit} onChange={(event) => updateItem(index,'unit',event.target.value)}>{['Packet','Kg','Litre','Piece','Pair','Box','Bag','Carton'].map((unit) => <option key={unit}>{unit}</option>)}</select></div>
                <div className="donor-field"><label htmlFor={`condition-${index}`}>Condition</label><select id={`condition-${index}`} className="input-field" disabled={category==='Ration'} value={category==='Ration'?'Sealed':item.itemCondition} onChange={(event) => updateItem(index,'itemCondition',event.target.value)}>{['New','Sealed','Good'].map((condition) => <option key={condition}>{condition}</option>)}</select></div>
                <button type="button" className="donor-remove-item" disabled={items.length===1} onClick={() => removeItem(index)} aria-label="Remove item"><Trash2 size={17} /></button>
              </div>)}</div>
            </div>

            <aside className="donor-collection-panel">
              <h3>Collection details</h3><p>We will use these details only to arrange collection.</p>
              <div className="donor-field"><label htmlFor="donor-phone">Phone number</label><PhoneInput id="donor-phone" required placeholder="03001234567" value={contact.phone} onChange={(phone) => setContact({ ...contact,phone })} /><small>03 is fixed. Enter the remaining 9 digits.</small></div>
              <div className="donor-field"><label htmlFor="collection-date">Preferred collection date</label><input id="collection-date" type="date" min={todayIso()} className="input-field" required value={contact.preferredDate} onChange={(event) => setContact({ ...contact,preferredDate:event.target.value })} /></div>
              <div className="donor-field"><label htmlFor="pickup-address">Complete pickup address</label><textarea id="pickup-address" className="input-field" required minLength="10" maxLength="500" rows="3" placeholder="House, street, area and city" value={contact.pickupAddress} onChange={(event) => setContact({ ...contact,pickupAddress:event.target.value })} /></div>
              <div className="donor-field"><label htmlFor="goods-notes">Notes (optional)</label><textarea id="goods-notes" className="input-field" maxLength="1000" rows="2" placeholder="Sizes, packing or preferred collection time" value={contact.notes} onChange={(event) => setContact({ ...contact,notes:event.target.value })} /></div>
            </aside>
          </div>

          <footer className="donor-modal-footer"><div><ShieldCheck size={17} /><span>Your donation will be recorded with a tracking reference.</span></div><div><button type="button" className="btn btn-glass" onClick={closeForm}>Cancel</button><button className="btn btn-primary" disabled={saving}><Truck size={18} /> {saving?'Scheduling…':'Schedule collection'}</button></div></footer>
        </form>
      </section>
    </div>, document.body)}

    <section className="donor-card">
      <div className="donor-section-heading"><div><h2>Goods donation history</h2><p>Follow collection and distribution status.</p></div></div>
      <div className="donor-table-wrap"><table className="donor-table"><thead><tr><th>Reference</th><th>Category</th><th>Items</th><th>Collection date</th><th>Status</th></tr></thead><tbody>{inKindDonations.map((donation) => <tr key={donation.id}><td style={{ fontWeight:700 }}>{donation.reference}</td><td>{categories.find((option) => option.name===donation.category)?.label || donation.category}</td><td>{donation.items.map((item) => `${item.name}: ${item.quantity} ${item.unit}`).join(' · ')}</td><td>{donation.preferredDate}</td><td><span className={`donor-status ${String(donation.status).toLowerCase()}`}>{donation.status}</span></td></tr>)}{!inKindDonations.length && <tr><td colSpan="5" className="donor-empty">Your goods collection history will appear here.</td></tr>}</tbody></table></div>
    </section>
  </div>;
}

