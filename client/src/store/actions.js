import { diffDays, formatDateDisplay, getTodayString } from '../utils/dateUtils';
import { calcBeamAmount, calcBeamTaka, round2 } from '../utils/formatters';
import { normalizeGst } from '../utils/gst';
import { calculateChallanGst, calculateChallanItemsSummary } from '../utils/gst';
import { selectOrderDelivered, selectPartyDetails } from './selectors';
import { nextNumber, sameText } from '../utils/numbering';
import { calcDcTotals, nextDcNumber, normalizeDcPieces } from '../utils/deliveryChallan';
import { calcRoundOff } from '../utils/taxInvoice';

const makeId = (prefix) => `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

export const canSupervisorEditDate = (dateStr, currentUser, settings) => {
  if (!currentUser) return { allowed: false, message: 'Please log in first.' };
  if (currentUser.role === 'admin') return { allowed: true };
  if (!dateStr) return { allowed: false, message: 'Please pick a date.' };

  const today = getTodayString();
  const maxDays = Number(settings?.supervisorBackdateDays ?? 2);
  if (dateStr > today) {
    return { allowed: false, message: 'Future dates are not allowed.' };
  }
  const daysBack = diffDays(dateStr, today);
  if (daysBack > maxDays) {
    return {
      allowed: false,
      message: `Supervisor can enter or edit only up to ${maxDays} days back.`,
    };
  }
  return { allowed: true };
};

export const createStoreActions = ({ state, setState, currentUser, showToast }) => {
  const isAdmin = currentUser?.role === 'admin';
  const actorName = currentUser?.name || 'User';

  const addYarnQuality = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return { ok: false, error: 'Please write a Yarn Quality name.' };
    const exists = (state.yarnQualities || []).some((q) => q.toLowerCase() === clean.toLowerCase());
    if (exists) return { ok: false, error: 'This Yarn Quality already exists.' };

    setState((prev) => ({
      ...prev,
      yarnQualities: [...(prev.yarnQualities || []), clean],
    }));
    showToast('Saved successfully');
    return { ok: true, value: clean };
  };

  const renameYarnQuality = (oldName, newName) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can change qualities.' };
    const clean = String(newName || '').trim();
    if (!clean) return { ok: false, error: 'Please write the new Yarn Quality name.' };
    const duplicate = (state.yarnQualities || []).some(
      (q) => q !== oldName && q.toLowerCase() === clean.toLowerCase()
    );
    if (duplicate) return { ok: false, error: 'Another Yarn Quality already has this name.' };

    setState((prev) => ({
      ...prev,
      yarnQualities: (prev.yarnQualities || []).map((q) => (q === oldName ? clean : q)),
      yarnPurchases: (prev.yarnPurchases || []).map((p) =>
        p.quality === oldName ? { ...p, quality: clean } : p
      ),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const addClothQuality = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return { ok: false, error: 'Please write a Cloth Quality name.' };
    const exists = (state.clothQualities || []).some((q) => q.toLowerCase() === clean.toLowerCase());
    if (exists) return { ok: false, error: 'This Cloth Quality already exists.' };

    setState((prev) => ({
      ...prev,
      clothQualities: [...(prev.clothQualities || []), clean],
    }));
    showToast('Saved successfully');
    return { ok: true, value: clean };
  };

  const renameClothQuality = (oldName, newName) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can change qualities.' };
    const clean = String(newName || '').trim();
    if (!clean) return { ok: false, error: 'Please write the new Cloth Quality name.' };
    const duplicate = (state.clothQualities || []).some(
      (q) => q !== oldName && q.toLowerCase() === clean.toLowerCase()
    );
    if (duplicate) return { ok: false, error: 'Another Cloth Quality already has this name.' };

    setState((prev) => ({
      ...prev,
      clothQualities: (prev.clothQualities || []).map((q) => (q === oldName ? clean : q)),
      karigarEntries: (prev.karigarEntries || []).map((e) =>
        e.quality === oldName ? { ...e, quality: clean } : e
      ),
      orders: (prev.orders || []).map((o) =>
        o.quality === oldName && o.itemType !== 'saree' ? { ...o, quality: clean } : o
      ),
      challans: (prev.challans || []).map((c) => ({
        ...c,
        items: (c.items || []).map((it) => (it.kind === 'cloth' && it.quality === oldName ? { ...it, quality: clean } : it)),
      })),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const saveParty = (payload) => {
    const name = String(payload.name || '').trim();
    const mobile = String(payload.mobile || '').trim();
    const city = String(payload.city || '').trim();
    const gst = normalizeGst(payload.gst);
    const type = payload.type === 'customer' ? 'customer' : 'seller';

    if (!name) return { ok: false, error: 'Please write the Party Name.' };
    if (!mobile) return { ok: false, error: 'Please write the Mobile Number.' };

    if (payload.id) {
      if (!isAdmin) return { ok: false, error: 'Only Admin can edit a party.' };
      setState((prev) => ({
        ...prev,
        parties: (prev.parties || []).map((p) =>
          p.id === payload.id
            ? { ...p, name, mobile, gst, city, type, updatedAt: new Date().toISOString(), updatedBy: actorName }
            : p
        ),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }

    const newParty = {
      id: makeId('PRT'),
      name,
      mobile,
      gst,
      city,
      type,
      createdBy: actorName,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      parties: [...(prev.parties || []), newParty],
    }));
    showToast('Saved successfully');
    return { ok: true, party: newParty, id: newParty.id };
  };

  const deleteParty = (partyId) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove a party.' };
    const { hasEntries } = selectPartyDetails(state, partyId);
    if (hasEntries) {
      return {
        ok: false,
        error: 'Cannot remove this party because they have saved yarn or order entries.',
      };
    }
    setState((prev) => ({
      ...prev,
      parties: (prev.parties || []).filter((p) => p.id !== partyId),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const saveYarnPurchase = (payload) => {
    const dateCheck = canSupervisorEditDate(payload.date, currentUser, state.settings);
    if (!dateCheck.allowed) return { ok: false, error: dateCheck.message };

    if (!payload.partyId) return { ok: false, error: 'Please select a Yarn Seller (Party).' };
    if (!payload.quality) return { ok: false, error: 'Please select a Yarn Quality.' };

    const kg = round2(payload.kg);
    if (kg <= 0) return { ok: false, error: 'Please enter Quantity (KG) greater than 0.' };

    const rawRate = String(payload.rate ?? '').trim();
    if (isAdmin && rawRate === '') {
      return { ok: false, error: 'Please enter Rate per KG.' };
    }
    const rate = isAdmin ? round2(rawRate) : 0;
    if (isAdmin && rate < 0) return { ok: false, error: 'Rate per KG cannot be negative.' };

    const paid = isAdmin ? round2(payload.paid || 0) : 0;
    if (isAdmin && paid < 0) return { ok: false, error: 'Paid Amount cannot be negative.' };

    const billNumber = String(payload.billNumber || '').trim();
    const dueDate = String(payload.dueDate || '').trim();
    if (dueDate && payload.date && dueDate < payload.date) {
      return { ok: false, error: 'Due Date cannot be before the Bill Date.' };
    }

    // Block duplicate party bill number for the same party
    if (billNumber) {
      const dup = (state.yarnPurchases || []).find(
        (p) =>
          p.id !== payload.id &&
          p.partyId === payload.partyId &&
          sameText(p.billNumber, billNumber)
      );
      if (dup) {
        return {
          ok: false,
          error: `Party Bill No "${billNumber}" is already saved for this party (${dup.billNo}). Please check the number.`,
        };
      }
    }

    const now = new Date().toISOString();

    if (payload.id) {
      const existing = (state.yarnPurchases || []).find((p) => p.id === payload.id);
      if (!existing) return { ok: false, error: 'Entry not found.' };
      if (!isAdmin) {
        const origDateCheck = canSupervisorEditDate(existing.date, currentUser, state.settings);
        if (!origDateCheck.allowed) return { ok: false, error: origDateCheck.message };
      }

      const finalRate = isAdmin ? rate : round2(existing.rate);
      const finalTotal = round2(kg * finalRate);
      const finalPaid = isAdmin ? paid : round2(existing.paid);
      const finalBalance = round2(finalTotal - finalPaid);

      setState((prev) => ({
        ...prev,
        yarnPurchases: prev.yarnPurchases.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                partyId: payload.partyId,
                date: payload.date,
                billNumber,
                dueDate,
                quality: payload.quality,
                kg,
                rate: finalRate,
                total: finalTotal,
                paid: finalPaid,
                balance: finalBalance,
                remarks: String(payload.remarks || '').trim(),
                updatedBy: actorName,
                updatedAt: now,
              }
            : item
        ),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id, billNo: existing.billNo };
    }

    const billNo = nextNumber('YB', [...(state.yarnPurchases || []), ...(state.archivedYarnSales || [])]);
    const total = round2(kg * rate);
    const balance = round2(total - paid);
    const newItem = {
      id: makeId('YRN'),
      billNo,
      partyId: payload.partyId,
      date: payload.date,
      billNumber,
      dueDate,
      quality: payload.quality,
      kg,
      rate,
      total,
      paid,
      balance,
      remarks: String(payload.remarks || '').trim(),
      createdBy: actorName,
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      yarnPurchases: [newItem, ...(prev.yarnPurchases || [])],
    }));
    showToast(`Saved successfully. Bill No ${billNo}`);
    return { ok: true, id: newItem.id, billNo };
  };

  const deleteYarnPurchase = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove yarn entries.' };
    setState((prev) => ({
      ...prev,
      yarnPurchases: (prev.yarnPurchases || []).filter((p) => p.id !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const saveKarigar = (payload) => {
    const name = String(payload.name || '').trim();
    const mobile = String(payload.mobile || '').trim();
    const status = payload.status === 'Left' ? 'Left' : 'Working';
    const rate = isAdmin ? round2(payload.rate || 0) : 0;
    const pieceRate = isAdmin ? round2(payload.pieceRate || 0) : 0;

    if (!name) return { ok: false, error: 'Please write the Karigar Name.' };
    if (isAdmin && rate < 0) return { ok: false, error: 'Per meter rate cannot be negative.' };
    if (isAdmin && pieceRate < 0) return { ok: false, error: 'Rate per saree piece cannot be negative.' };

    if (payload.id) {
      if (!isAdmin) return { ok: false, error: 'Only Admin can edit Karigar details or rate.' };
      setState((prev) => ({
        ...prev,
        karigars: (prev.karigars || []).map((k) =>
          k.id === payload.id ? { ...k, name, mobile, rate, pieceRate, status } : k
        ),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }

    const newKarigar = {
      id: makeId('KGR'),
      name,
      mobile,
      rate,
      pieceRate,
      status: 'Working',
      createdBy: actorName,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      karigars: [...(prev.karigars || []), newKarigar],
    }));
    showToast('Saved successfully');
    return { ok: true, karigar: newKarigar, id: newKarigar.id };
  };

  const saveKarigarEntry = (payload) => {
    const dateCheck = canSupervisorEditDate(payload.date, currentUser, state.settings);
    if (!dateCheck.allowed) return { ok: false, error: dateCheck.message };

    if (!payload.karigarId) return { ok: false, error: 'Please select a Karigar.' };
    if (!payload.quality) return { ok: false, error: 'Please select a Cloth Quality.' };

    const meter = round2(payload.meter);
    if (meter <= 0) return { ok: false, error: 'Please enter Meter greater than 0.' };

    const karigar = (state.karigars || []).find((k) => k.id === payload.karigarId);
    const operatorId = payload.operatorId || '';
    const now = new Date().toISOString();

    if (payload.id) {
      const existing = (state.karigarEntries || []).find((e) => e.id === payload.id);
      if (!existing) return { ok: false, error: 'Entry not found.' };
      if (!isAdmin) {
        const origCheck = canSupervisorEditDate(existing.date, currentUser, state.settings);
        if (!origCheck.allowed) return { ok: false, error: origCheck.message };
      }

      // Keep saved rate when karigar didn't change, else snapshot current rate
      const rateSnapshot =
        existing.karigarId === payload.karigarId
          ? round2(existing.rateSnapshot)
          : round2(karigar?.rate || 0);

      setState((prev) => ({
        ...prev,
        karigarEntries: prev.karigarEntries.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                date: payload.date,
                karigarId: payload.karigarId,
                operatorId,
                quality: payload.quality,
                meter,
                remarks: String(payload.remarks || '').trim(),
                rateSnapshot,
                updatedBy: actorName,
                updatedAt: now,
              }
            : item
        ),
      }));
      showToast('Saved successfully');
      return { ok: true };
    }

    const newEntry = {
      id: makeId('KE'),
      date: payload.date,
      karigarId: payload.karigarId,
      operatorId,
      quality: payload.quality,
      meter,
      remarks: String(payload.remarks || '').trim(),
      rateSnapshot: round2(karigar?.rate || 0),
      createdBy: actorName,
      createdAt: now,
    };

    setState((prev) => ({
      ...prev,
      karigarEntries: [newEntry, ...(prev.karigarEntries || [])],
    }));
    showToast('Saved successfully');
    return { ok: true, id: newEntry.id };
  };

  const addSareeQuality = (name) => {
    const clean = String(name || '').trim();
    if (!clean) return { ok: false, error: 'Please write a Saree Quality name.' };
    const exists = (state.sareeQualities || []).some((q) => sameText(q, clean));
    if (exists) return { ok: false, error: 'This Saree Quality already exists.' };
    setState((prev) => ({ ...prev, sareeQualities: [...(prev.sareeQualities || []), clean] }));
    showToast('Saved successfully');
    return { ok: true, value: clean };
  };

  const saveSareeEntry = (payload) => {
    const dateCheck = canSupervisorEditDate(payload.date, currentUser, state.settings);
    if (!dateCheck.allowed) return { ok: false, error: dateCheck.message };

    if (!payload.karigarId) return { ok: false, error: 'Please select a Karigar.' };
    const designNo = String(payload.designNo || '').trim();
    if (!designNo) return { ok: false, error: 'Please write the Saree Design No.' };
    if (!payload.quality) return { ok: false, error: 'Please select a Saree Quality.' };

    const pieces = Number(payload.pieces);
    if (!Number.isInteger(pieces) || pieces <= 0) {
      return { ok: false, error: 'Please enter Pieces as a whole number greater than 0.' };
    }

    const karigar = (state.karigars || []).find((k) => k.id === payload.karigarId);
    const operatorId = payload.operatorId || '';
    const remarks = String(payload.remarks || '').trim();
    const now = new Date().toISOString();

    if (payload.id) {
      const existing = (state.sareeEntries || []).find((e) => e.id === payload.id);
      if (!existing) return { ok: false, error: 'Entry not found.' };
      if (!isAdmin) {
        const origCheck = canSupervisorEditDate(existing.date, currentUser, state.settings);
        if (!origCheck.allowed) return { ok: false, error: origCheck.message };
      }
      const pieceRateSnapshot =
        existing.karigarId === payload.karigarId
          ? round2(existing.pieceRateSnapshot)
          : round2(karigar?.pieceRate || 0);

      setState((prev) => ({
        ...prev,
        sareeEntries: (prev.sareeEntries || []).map((item) =>
          item.id === payload.id
            ? {
                ...item,
                date: payload.date,
                karigarId: payload.karigarId,
                designNo,
                quality: payload.quality,
                pieces,
                operatorId,
                remarks,
                pieceRateSnapshot,
                updatedBy: actorName,
                updatedAt: now,
              }
            : item
        ),
      }));
      showToast('Saved successfully');
      return { ok: true };
    }

    const newEntry = {
      id: makeId('SE'),
      date: payload.date,
      karigarId: payload.karigarId,
      designNo,
      quality: payload.quality,
      pieces,
      operatorId,
      remarks,
      pieceRateSnapshot: round2(karigar?.pieceRate || 0),
      createdBy: actorName,
      createdAt: now,
    };
    setState((prev) => ({ ...prev, sareeEntries: [newEntry, ...(prev.sareeEntries || [])] }));
    showToast('Saved successfully');
    return { ok: true, id: newEntry.id };
  };

  const deleteSareeEntry = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove saree entries.' };
    setState((prev) => ({
      ...prev,
      sareeEntries: (prev.sareeEntries || []).filter((e) => e.id !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const saveOperator = (payload) => {
    const name = String(payload.name || '').trim();
    const mobile = String(payload.mobile || '').trim();
    const status = payload.status === 'Left' ? 'Left' : 'Working';
    if (!name) return { ok: false, error: 'Please write the Operator Name.' };

    if (payload.id) {
      if (!isAdmin) return { ok: false, error: 'Only Admin can edit Operator details.' };
      setState((prev) => ({
        ...prev,
        operators: (prev.operators || []).map((o) => (o.id === payload.id ? { ...o, name, mobile, status } : o)),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }
    const newOperator = {
      id: makeId('OPR'),
      name,
      mobile,
      status: 'Working',
      createdBy: actorName,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, operators: [...(prev.operators || []), newOperator] }));
    showToast('Saved successfully');
    return { ok: true, id: newOperator.id };
  };

  const deleteKarigarEntry = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove Karigar work entries.' };
    setState((prev) => ({
      ...prev,
      karigarEntries: (prev.karigarEntries || []).filter((e) => e.id !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const addKarigarTransaction = ({ karigarId, date, type, amount, note }) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can record advances or payments.' };
    if (!karigarId) return { ok: false, error: 'Please select a Karigar.' };
    if (!date) return { ok: false, error: 'Please pick a Date.' };
    const cleanAmount = round2(amount);
    if (cleanAmount <= 0) return { ok: false, error: 'Please enter an amount greater than 0.' };

    const tx = {
      id: makeId('KT'),
      karigarId,
      date,
      type: type === 'advance' ? 'advance' : 'payment',
      amount: cleanAmount,
      note: String(note || '').trim(),
      createdBy: actorName,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      karigarTransactions: [tx, ...(prev.karigarTransactions || [])],
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const deleteKarigarTransaction = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove payment records.' };
    setState((prev) => ({
      ...prev,
      karigarTransactions: (prev.karigarTransactions || []).filter((t) => t.id !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- WARPING ----------
  const saveWarpingPerson = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can add or edit warping people.' };
    const name = String(payload.name || '').trim();
    if (!name) return { ok: false, error: 'Please write the Name.' };
    const type = payload.type === 'master' ? 'master' : 'worker';
    const ratePerBeam = round2(payload.ratePerBeam || 0);
    if (ratePerBeam < 0) return { ok: false, error: 'Rate per Beam cannot be negative.' };
    const record = {
      name,
      mobile: String(payload.mobile || '').trim(),
      type,
      ratePerBeam,
      status: payload.status === 'Left' ? 'Left' : 'Working',
    };
    if (payload.id) {
      setState((prev) => ({
        ...prev,
        warpingPeople: (prev.warpingPeople || []).map((p) => (p.id === payload.id ? { ...p, ...record } : p)),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }
    const person = { id: makeId('WP'), ...record, status: 'Working', createdBy: actorName, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, warpingPeople: [...(prev.warpingPeople || []), person] }));
    showToast('Saved successfully');
    return { ok: true, id: person.id };
  };

  const saveBeamEntry = (payload) => {
    const dateCheck = canSupervisorEditDate(payload.date, currentUser, state.settings);
    if (!dateCheck.allowed) return { ok: false, error: dateCheck.message };
    if (!payload.personId) return { ok: false, error: 'Please select the Warping Person.' };
    const beamNo = String(payload.beamNo || '').trim();
    if (!beamNo) return { ok: false, error: 'Please write the Beam Number.' };
    const dup = (state.beamEntries || []).find((b) => b.id !== payload.id && sameText(b.beamNo, beamNo));
    if (dup) {
      return { ok: false, error: `Beam Number "${beamNo}" is already saved on ${formatDateDisplay(dup.date)}. Please use a different number.` };
    }
    if (!payload.material) return { ok: false, error: 'Please select the Material / Yarn Quality.' };
    const meter = round2(payload.meter);
    if (meter <= 0) return { ok: false, error: 'Please enter Total Meter greater than 0.' };
    const rawLicence = String(payload.licence ?? '').trim();
    if (rawLicence === '') return { ok: false, error: 'Please enter Licence.' };
    const licence = round2(rawLicence);
    if (!(licence > 0)) return { ok: false, error: 'Licence must be greater than 0.' };
    const rawRate = String(payload.rate ?? '').trim();
    if (rawRate === '') return { ok: false, error: 'Please enter Rate per Taka.' };
    const rate = round2(rawRate);
    if (rate < 0) return { ok: false, error: 'Rate per Taka cannot be negative.' };
    // Meter ÷ Licence = Taka; full Taka × Rate = Amount
    const autoTaka = calcBeamTaka(meter, licence);
    const amount = calcBeamAmount(meter, licence, rate);

    const parseOptionalNum = (raw, label) => {
      const s = String(raw ?? '').trim();
      if (s === '') return { ok: true, value: 0 };
      const n = Number(s);
      if (!Number.isFinite(n) || n < 0) return { ok: false, error: `${label} cannot be negative.` };
      return { ok: true, value: round2(n) };
    };
    const tarCheck = parseOptionalNum(payload.tar, 'Tar');
    if (!tarCheck.ok) return tarCheck;
    const panoCheck = parseOptionalNum(payload.pano, 'Pano');
    if (!panoCheck.ok) return panoCheck;

    const person = (state.warpingPeople || []).find((p) => p.id === payload.personId);
    const record = {
      date: payload.date,
      personId: payload.personId,
      beamNo,
      material: payload.material,
      taka: autoTaka,
      tar: tarCheck.value,
      pano: panoCheck.value,
      meter,
      licence,
      rate,
      amount,
      remarks: String(payload.remarks || '').trim(),
    };
    const now = new Date().toISOString();

    if (payload.id) {
      const existing = (state.beamEntries || []).find((b) => b.id === payload.id);
      if (!existing) return { ok: false, error: 'Entry not found.' };
      if (!isAdmin) {
        const origCheck = canSupervisorEditDate(existing.date, currentUser, state.settings);
        if (!origCheck.allowed) return { ok: false, error: origCheck.message };
      }
      const rateSnapshot =
        existing.personId === payload.personId ? round2(existing.rateSnapshot) : round2(person?.ratePerBeam || 0);
      setState((prev) => ({
        ...prev,
        beamEntries: (prev.beamEntries || []).map((b) => {
          if (b.id !== payload.id) return b;
          // eslint-disable-next-line no-unused-vars
          const { partyId: _drop, ...rest } = b;
          return { ...rest, ...record, rateSnapshot, updatedBy: actorName, updatedAt: now };
        }),
      }));
      showToast('Saved successfully');
      return { ok: true };
    }

    const entry = {
      id: makeId('BE'),
      ...record,
      rateSnapshot: round2(person?.ratePerBeam || 0),
      createdBy: actorName,
      createdAt: now,
    };
    setState((prev) => ({ ...prev, beamEntries: [entry, ...(prev.beamEntries || [])] }));
    showToast('Saved successfully');
    return { ok: true, id: entry.id };
  };

  const deleteBeamEntry = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove beam entries.' };
    const onWarp = (state.warpingBills || []).find((b) => (b.beamIds || []).includes(id));
    const onBeam = (state.beamBills || []).find((b) => (b.beamIds || []).includes(id));
    if (onWarp || onBeam) {
      return {
        ok: false,
        error: `This beam is on bill ${(onWarp || onBeam).billNo}. Remove it from that bill first.`,
      };
    }
    setState((prev) => ({ ...prev, beamEntries: (prev.beamEntries || []).filter((b) => b.id !== id) }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // kind: 'warping' (WB- bill for warping work) or 'beam' (BB- bill for beams supplied)
  const saveWarpBill = (kind, payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can make bills.' };
    const key = kind === 'beam' ? 'beamBills' : 'warpingBills';
    const prefix = kind === 'beam' ? 'BB' : 'WB';
    if (!payload.partyId) return { ok: false, error: 'Please select the Party.' };
    if (!payload.date) return { ok: false, error: 'Please pick the Bill Date.' };
    const beamIds = Array.from(new Set(payload.beamIds || []));
    if (beamIds.length === 0) return { ok: false, error: 'Please tick at least one beam.' };
    const rawRate = String(payload.rate ?? '').trim();
    if (rawRate === '') return { ok: false, error: 'Please enter Rate per Meter.' };
    const rate = round2(rawRate);
    if (rate < 0) return { ok: false, error: 'Rate per Meter cannot be negative.' };

    // A beam can be on only one bill of each kind
    const clash = (state[key] || []).find(
      (b) => b.id !== payload.id && (b.beamIds || []).some((id) => beamIds.includes(id))
    );
    if (clash) return { ok: false, error: `One of the ticked beams is already on bill ${clash.billNo}.` };

    const record = {
      date: payload.date,
      partyId: payload.partyId,
      beamIds,
      material: String(payload.material || '').trim(),
      rate,
      remarks: String(payload.remarks || '').trim(),
      ...(kind === 'warping' ? { preparedBy: String(payload.preparedBy || actorName).trim() } : {}),
    };
    const now = new Date().toISOString();

    if (payload.id) {
      setState((prev) => ({
        ...prev,
        [key]: (prev[key] || []).map((b) =>
          b.id === payload.id ? { ...b, ...record, updatedBy: actorName, updatedAt: now } : b
        ),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }
    const billNo = nextNumber(prefix, state[key]);
    const bill = { id: makeId(prefix + 'L'), billNo, ...record, createdBy: actorName, createdAt: now };
    setState((prev) => ({ ...prev, [key]: [bill, ...(prev[key] || [])] }));
    showToast(`Saved successfully. Bill No ${billNo}`);
    return { ok: true, id: bill.id, billNo };
  };

  const deleteWarpBill = (kind, id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove bills.' };
    const key = kind === 'beam' ? 'beamBills' : 'warpingBills';
    setState((prev) => ({ ...prev, [key]: (prev[key] || []).filter((b) => b.id !== id) }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const addWarpingTransaction = ({ personId, date, type, amount, note }) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can record advances or payments.' };
    if (!personId) return { ok: false, error: 'Please select a person.' };
    if (!date) return { ok: false, error: 'Please pick a Date.' };
    const cleanAmount = round2(amount);
    if (cleanAmount <= 0) return { ok: false, error: 'Please enter an amount greater than 0.' };
    const tx = {
      id: makeId('WT'),
      personId,
      date,
      type: type === 'advance' ? 'advance' : 'payment',
      amount: cleanAmount,
      note: String(note || '').trim(),
      createdBy: actorName,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, warpingTransactions: [tx, ...(prev.warpingTransactions || [])] }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const deleteWarpingTransaction = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove payment records.' };
    setState((prev) => ({
      ...prev,
      warpingTransactions: (prev.warpingTransactions || []).filter((t) => t.id !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // After any challan change: order status follows delivered quantity (from challans)
  const syncOrderStatuses = (next, revertedOrderIds = new Set()) => ({
    ...next,
    orders: (next.orders || []).map((o) => {
      if (o.status === 'Cancelled') return o;
      const delivered = selectOrderDelivered(next, o);
      if (delivered >= Number(o.requiredMeter || 0) && delivered > 0) return o.status === 'Delivered' ? o : { ...o, status: 'Delivered' };
      if (o.status === 'Delivered' && (revertedOrderIds.has(o.id) || delivered > 0)) return { ...o, status: 'Pending' };
      return o;
    }),
  });

  // Order advance is kept as a linked receipt (money in, against Maal)
  const syncAdvanceReceipt = (receipts, order, now) => {
    const list = receipts || [];
    const existing = list.find((r) => r.orderId === order.id);
    const amount = round2(order.advance || 0);
    if (amount <= 0) return list.filter((r) => r.orderId !== order.id);
    if (existing) {
      return list.map((r) =>
        r.orderId === order.id ? { ...r, amount, partyId: order.partyId, date: order.orderDate, updatedBy: actorName, updatedAt: now } : r
      );
    }
    const no = nextNumber('RC', list.filter((r) => r.direction === 'in'), 'no');
    return [
      {
        id: makeId('RCP'),
        no,
        direction: 'in',
        date: order.orderDate,
        partyId: order.partyId,
        against: 'maal',
        amount,
        mode: 'Cash',
        reference: '',
        remarks: 'Order advance',
        orderId: order.id,
        createdBy: actorName,
        createdAt: now,
      },
      ...list,
    ];
  };

  const saveOrder = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can add or edit orders.' };
    if (!payload.partyId) return { ok: false, error: 'Please select a Customer (Party).' };
    if (!payload.orderDate) return { ok: false, error: 'Please select Order Date.' };
    if (!payload.deliveryDate) return { ok: false, error: 'Please select Deliver by date.' };
    const itemType = payload.itemType === 'saree' ? 'saree' : 'cloth';
    const designNo = itemType === 'saree' ? String(payload.designNo || '').trim() : '';
    if (itemType === 'saree' && !designNo) return { ok: false, error: 'Please write the Saree Design No.' };
    if (!payload.quality) return { ok: false, error: itemType === 'saree' ? 'Please select a Saree Quality.' : 'Please select a Cloth Quality.' };

    const requiredMeter = round2(payload.requiredMeter);
    if (requiredMeter <= 0) {
      return { ok: false, error: itemType === 'saree' ? 'Required Pieces must be greater than 0.' : 'Required Meter must be greater than 0.' };
    }
    if (itemType === 'saree' && !Number.isInteger(requiredMeter)) return { ok: false, error: 'Pieces must be a whole number.' };

    const rawRate = String(payload.rate ?? '').trim();
    if (rawRate === '') return { ok: false, error: itemType === 'saree' ? 'Please enter Rate per Piece.' : 'Please enter Rate per Meter.' };
    const rate = round2(rawRate);
    if (rate < 0) return { ok: false, error: 'Rate cannot be negative.' };

    const advance = round2(payload.advance || 0);
    if (advance < 0) return { ok: false, error: 'Advance cannot be negative.' };

    const status = ['Pending', 'In Production', 'Ready', 'Delivered', 'Cancelled'].includes(payload.status) ? payload.status : 'Pending';
    const now = new Date().toISOString();
    const record = {
      partyId: payload.partyId,
      orderDate: payload.orderDate,
      deliveryDate: payload.deliveryDate,
      itemType,
      designNo,
      quality: payload.quality,
      requiredMeter,
      rate,
      advance,
      brokerId: payload.brokerId || '',
      status,
      remarks: String(payload.remarks || '').trim(),
    };

    if (payload.id) {
      const existing = (state.orders || []).find((o) => o.id === payload.id);
      if (!existing) return { ok: false, error: 'Order not found.' };
      const order = { ...existing, ...record, updatedBy: actorName, updatedAt: now };
      setState((prev) => ({
        ...prev,
        orders: (prev.orders || []).map((o) => (o.id === payload.id ? order : o)),
        receipts: syncAdvanceReceipt(prev.receipts, order, now),
      }));
      showToast('Saved successfully');
      return { ok: true };
    }

    const order = { id: makeId('ORD'), ...record, createdBy: actorName, createdAt: now };
    setState((prev) => ({
      ...prev,
      orders: [order, ...(prev.orders || [])],
      receipts: syncAdvanceReceipt(prev.receipts, order, now),
    }));
    showToast('Saved successfully');
    return { ok: true, id: order.id };
  };

  const deleteOrder = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove orders.' };
    const linked = (state.challans || []).filter((c) => c.orderId === id);
    if (linked.length > 0) {
      return {
        ok: false,
        error: `This order has challan ${linked.map((c) => c.challanNo).join(', ')}. Remove the challan first.`,
      };
    }
    setState((prev) => ({
      ...prev,
      orders: (prev.orders || []).filter((o) => o.id !== id),
      receipts: (prev.receipts || []).filter((r) => r.orderId !== id),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- CHALLANS ----------
  const saveChallan = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can make challans.' };
    if (!payload.date) return { ok: false, error: 'Please pick the Challan Date.' };
    if (!payload.partyId) return { ok: false, error: 'Please select the Party.' };

    const items = [];
    for (const [i, raw] of (payload.items || []).entries()) {
      const kind = raw.kind === 'saree' ? 'saree' : 'cloth';
      const qty = round2(raw.qty);
      const line = `Row ${i + 1}`;
      if (!raw.quality) return { ok: false, error: `${line}: please choose the ${kind === 'saree' ? 'Saree' : 'Cloth'} Quality.` };
      const designNo = kind === 'saree' ? String(raw.designNo || '').trim() : '';
      if (kind === 'saree' && !designNo) return { ok: false, error: `${line}: please write the Saree Design No.` };
      if (qty <= 0) return { ok: false, error: `${line}: please enter ${kind === 'saree' ? 'Pieces' : 'Meters'} greater than 0.` };
      if (kind === 'saree' && !Number.isInteger(qty)) return { ok: false, error: `${line}: pieces must be a whole number.` };
      const rate = round2(raw.rate || 0);
      if (rate < 0) return { ok: false, error: `${line}: rate cannot be negative.` };
      items.push({ kind, quality: raw.quality, designNo, qty, rate });
    }
    if (items.length === 0) return { ok: false, error: 'Please add at least one item row.' };

    const order = payload.orderId ? (state.orders || []).find((o) => o.id === payload.orderId) : null;
    if (payload.orderId && !order) return { ok: false, error: 'Linked order not found.' };
    if (order && order.partyId !== payload.partyId) return { ok: false, error: 'The linked order belongs to another party.' };
    const broker = (state.brokers || []).find((b) => b.id === payload.brokerId);

    const existing = payload.id ? (state.challans || []).find((c) => c.id === payload.id) : null;
    if (payload.id && !existing) return { ok: false, error: 'Challan not found.' };
    const commissionPct =
      existing && existing.brokerId === (payload.brokerId || '')
        ? Number(existing.commissionPct || 0)
        : Number(broker?.commissionPct || 0);

    const gstType = ['none', 'cgst_sgst', 'igst'].includes(payload.gstType) ? payload.gstType : 'none';
    const rawGstRate = gstType === 'none' ? 0 : round2(payload.gstRate || 0);
    if (gstType !== 'none' && (rawGstRate < 0 || rawGstRate > 100)) {
      return { ok: false, error: 'GST Rate must be between 0% and 100%.' };
    }
    const itemsSummary = calculateChallanItemsSummary(items);
    const gst = calculateChallanGst({
      basicAmount: itemsSummary.basicAmount,
      gstType,
      gstRate: rawGstRate,
    });

    const record = {
      date: payload.date,
      partyId: payload.partyId,
      orderId: payload.orderId || '',
      brokerId: payload.brokerId || '',
      commissionPct,
      items,
      basicAmount: gst.basicAmount,
      gstType: gst.gstType,
      gstRate: gst.gstRate,
      cgstAmount: gst.cgstAmount,
      sgstAmount: gst.sgstAmount,
      igstAmount: gst.igstAmount,
      totalGst: gst.totalGst,
      grandTotal: gst.grandTotal,
      transportName: String(payload.transportName || '').trim(),
      vehicleNo: String(payload.vehicleNo || '').trim().toUpperCase(),
      lrNo: String(payload.lrNo || '').trim(),
      status: payload.status === 'Delivered' ? 'Delivered' : 'Issued',
      remarks: String(payload.remarks || '').trim(),
    };
    const now = new Date().toISOString();

    if (existing) {
      setState((prev) =>
        syncOrderStatuses({
          ...prev,
          challans: (prev.challans || []).map((c) => (c.id === existing.id ? { ...c, ...record, updatedBy: actorName, updatedAt: now } : c)),
        })
      );
      showToast('Saved successfully');
      return { ok: true, id: existing.id, challanNo: existing.challanNo };
    }

    const challanNo = nextNumber('CH', state.challans, 'challanNo');
    if ((state.challans || []).some((c) => sameText(c.challanNo, challanNo))) {
      return { ok: false, error: `Challan No ${challanNo} already exists. Please try again.` };
    }
    const challan = { id: makeId('CHL'), challanNo, ...record, issuedBy: actorName, createdBy: actorName, createdAt: now };
    setState((prev) => syncOrderStatuses({ ...prev, challans: [challan, ...(prev.challans || [])] }));
    showToast(`Saved successfully. Challan No ${challanNo}`);
    return { ok: true, id: challan.id, challanNo };
  };

  const deleteChallan = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove challans.' };
    setState((prev) => {
      const removed = (prev.challans || []).find((c) => c.id === id);
      const reverted = new Set(removed?.orderId ? [removed.orderId] : []);
      return syncOrderStatuses({ ...prev, challans: (prev.challans || []).filter((c) => c.id !== id) }, reverted);
    });
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- FACTORIES (company details for Delivery Challan) ----------
  const saveFactory = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can add or edit factories.' };
    const name = String(payload.name || '').trim();
    if (!name) return { ok: false, error: 'Please write the Factory / Company Name.' };
    const dup = (state.factories || []).find((f) => f.id !== payload.id && sameText(f.name, name));
    if (dup) return { ok: false, error: `Factory "${name}" already exists.` };
    const record = {
      name,
      tagline: String(payload.tagline || '').trim(),
      address: String(payload.address || '').trim(),
      gst: normalizeGst(payload.gst),
      pan: String(payload.pan || '').trim().toUpperCase(),
      phone: String(payload.phone || '').trim(),
      terms: String(payload.terms || '').trim(),
      status: payload.status === 'Inactive' ? 'Inactive' : 'Active',
    };
    const now = new Date().toISOString();
    if (payload.id) {
      if (!(state.factories || []).some((f) => f.id === payload.id)) return { ok: false, error: 'Factory not found.' };
      setState((prev) => ({
        ...prev,
        factories: (prev.factories || []).map((f) => (f.id === payload.id ? { ...f, ...record, updatedBy: actorName, updatedAt: now } : f)),
      }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }
    const factory = { id: makeId('FAC'), ...record, createdBy: actorName, createdAt: now };
    setState((prev) => ({ ...prev, factories: [...(prev.factories || []), factory] }));
    showToast('Saved successfully');
    return { ok: true, id: factory.id };
  };

  const deleteFactory = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove factories.' };
    const used = (state.deliveryChallans || []).filter((c) => c.factoryId === id).length;
    if (used > 0) {
      return { ok: false, error: `Cannot remove: this factory has ${used} Delivery Challan(s). Mark it Inactive instead.` };
    }
    setState((prev) => ({ ...prev, factories: (prev.factories || []).filter((f) => f.id !== id) }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- DELIVERY CHALLANS (separate from Challan Bills above) ----------
  const saveDeliveryChallan = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can make delivery challans.' };
    const factory = (state.factories || []).find((f) => f.id === payload.factoryId);
    if (!factory) return { ok: false, error: 'Please select the Factory first.' };
    if (!payload.date) return { ok: false, error: 'Please pick the Challan Date.' };

    const existing = payload.id ? (state.deliveryChallans || []).find((c) => c.id === payload.id) : null;
    if (payload.id && !existing) return { ok: false, error: 'Delivery Challan not found.' };
    if (existing && existing.factoryId !== factory.id) return { ok: false, error: 'This challan belongs to another factory.' };

    const challanNo = String(payload.challanNo || '').trim() || nextDcNumber(state.deliveryChallans, factory.id);
    const dup = (state.deliveryChallans || []).find(
      (c) => c.factoryId === factory.id && c.id !== payload.id && sameText(c.challanNo, challanNo)
    );
    if (dup) {
      return { ok: false, error: `Challan No ${challanNo} is already used for ${factory.name} on ${formatDateDisplay(dup.date)}.` };
    }

    // A Challan Bill is made automatically, so the party must be a saved party
    const party = (state.parties || []).find((p) => p.id === payload.partyId);
    if (!party) return { ok: false, error: 'Please choose the Party from the saved party list.' };
    const partyName = String(payload.partyName || '').trim() || party.name;
    const gstType = ['none', 'cgst_sgst', 'igst'].includes(payload.gstType) ? payload.gstType : 'none';
    const gstRate = gstType === 'none' ? 0 : round2(payload.gstRate || 0);
    if (gstRate < 0 || gstRate > 100) return { ok: false, error: 'GST Rate must be between 0% and 100%.' };

    // Challan type: Cloth (meter grid, one quality) or Saree (design-wise item rows, like the Challan Bill)
    const itemType = payload.itemType === 'saree' ? 'saree' : 'cloth';
    let quality = '';
    let rate = 0;
    let pieces = [];
    let sareeItems = [];
    let totals;
    let billItems;
    if (itemType === 'saree') {
      for (const [i, raw] of (payload.sareeItems || []).entries()) {
        const line = `Row ${i + 1}`;
        const designNo = String(raw.designNo || '').trim();
        const q = String(raw.quality || '').trim();
        const rawQty = String(raw.qty ?? '').trim();
        const rawItemRate = String(raw.rate ?? '').trim();
        if (!designNo && !q && rawQty === '' && rawItemRate === '') continue; // fully blank row
        if (!designNo) return { ok: false, error: `${line}: please write the Saree Design No.` };
        if (!q) return { ok: false, error: `${line}: please choose the Saree Quality.` };
        const qty = round2(rawQty);
        if (qty <= 0) return { ok: false, error: `${line}: please enter Pieces greater than 0.` };
        if (!Number.isInteger(qty)) return { ok: false, error: `${line}: pieces must be a whole number.` };
        if (rawItemRate === '') return { ok: false, error: `${line}: please enter Rate per piece (needed for the Challan Bill).` };
        const itemRate = round2(rawItemRate);
        if (!Number.isFinite(Number(rawItemRate)) || itemRate < 0) return { ok: false, error: `${line}: rate cannot be negative.` };
        sareeItems.push({ designNo, quality: q, qty, rate: itemRate });
      }
      if (sareeItems.length === 0) return { ok: false, error: 'Please add at least one Saree item.' };
      totals = { totalPieces: round2(sareeItems.reduce((s, it) => s + it.qty, 0)), totalMeters: 0 };
      billItems = sareeItems.map((it) => ({ kind: 'saree', quality: it.quality, designNo: it.designNo, qty: it.qty, rate: it.rate }));
    } else {
      quality = String(payload.quality || '').trim();
      if (!quality) return { ok: false, error: 'Please choose the Quality.' };
      const rawRate = String(payload.rate ?? '').trim();
      if (rawRate === '') return { ok: false, error: 'Please enter Rate per meter (needed for the Challan Bill).' };
      rate = round2(rawRate);
      if (!Number.isFinite(Number(rawRate)) || rate < 0) return { ok: false, error: 'Rate cannot be negative.' };
      for (const [i, p] of (payload.pieces || []).entries()) {
        const raw = String(p?.meter ?? '').trim();
        if (raw === '') continue;
        const n = Number(raw);
        if (!Number.isFinite(n) || n < 0) return { ok: false, error: `SrNo ${i + 1}: meter must be a positive number.` };
      }
      pieces = normalizeDcPieces(payload.pieces);
      if (pieces.length === 0) return { ok: false, error: 'Please add at least one Meter entry.' };
      totals = calcDcTotals(pieces);
      billItems = [{ kind: 'cloth', quality, designNo: '', qty: totals.totalMeters, rate }];
    }
    // Same formula the Challan Bill uses, so the saved round-off always matches the bill
    const basicAmount = calculateChallanItemsSummary(billItems).basicAmount;
    const broker = (state.brokers || []).find((b) => b.id === payload.brokerId);

    const record = {
      factoryId: factory.id,
      challanNo,
      date: payload.date,
      partyId: party.id,
      partyName,
      partyAddress: String(payload.partyAddress || '').trim(),
      partyGst: normalizeGst(payload.partyGst),
      partyState: String(payload.partyState || '').trim(),
      partyStateCode: String(payload.partyStateCode || '').trim(),
      partyPan: String(payload.partyPan || '').trim().toUpperCase(),
      hsnCode: String(payload.hsnCode || '').trim(),
      brokerId: broker ? broker.id : '',
      brokerName: broker ? broker.name : String(payload.brokerName || '').trim(),
      itemType,
      quality,
      pieces,
      sareeItems,
      totalPieces: totals.totalPieces,
      totalMeters: totals.totalMeters,
      rate,
      gstType,
      gstRate,
      orderNo: String(payload.orderNo || '').trim(),
      orderDate: payload.orderDate || '',
      lrNo: String(payload.lrNo || '').trim(),
      lrDate: payload.lrDate || '',
      vehicleNo: String(payload.vehicleNo || '').trim().toUpperCase(),
      destination: String(payload.destination || '').trim(),
      transportName: String(payload.transportName || '').trim(),
      remarks: String(payload.remarks || '').trim(),
    };
    const now = new Date().toISOString();
    const dcId = existing ? existing.id : makeId('DC');

    // ---- Linked Challan Bill: made / updated through the normal Challan Bill save ----
    const existingBill = existing?.challanBillId ? (state.challans || []).find((c) => c.id === existing.challanBillId) : null;
    const billRes = saveChallan({
      id: existingBill ? existingBill.id : null,
      date: record.date,
      partyId: party.id,
      orderId: existingBill?.orderId || '',
      brokerId: record.brokerId,
      items: billItems,
      gstType,
      gstRate,
      transportName: record.transportName,
      vehicleNo: record.vehicleNo,
      lrNo: record.lrNo,
      status: existingBill?.status || 'Issued',
      remarks: existingBill?.remarks || `From Delivery Challan ${challanNo} (${factory.name})`,
    });
    if (!billRes.ok) return { ok: false, error: `Challan Bill: ${billRes.error}` };
    const billGrand = calculateChallanGst({ basicAmount, gstType, gstRate }).grandTotal;
    const roundOff = calcRoundOff(billGrand);

    setState((prev) => {
      const dcRecord = { ...record, challanBillId: billRes.id };
      const deliveryChallans = existing
        ? (prev.deliveryChallans || []).map((c) => (c.id === dcId ? { ...c, ...dcRecord, updatedBy: actorName, updatedAt: now } : c))
        : [{ id: dcId, ...dcRecord, createdBy: actorName, createdAt: now }, ...(prev.deliveryChallans || [])];
      return {
        ...prev,
        deliveryChallans,
        challans: (prev.challans || []).map((c) =>
          c.id === billRes.id ? { ...c, deliveryChallanId: dcId, factoryId: factory.id, roundOff } : c
        ),
      };
    });
    showToast(`Saved successfully. Delivery Challan No ${challanNo} • Challan Bill ${billRes.challanNo} ready`);
    return { ok: true, id: dcId, challanNo, billId: billRes.id, billNo: billRes.challanNo };
  };

  // Removing a Delivery Challan also removes the Challan Bill made from it
  const deleteDeliveryChallan = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove delivery challans.' };
    const dc = (state.deliveryChallans || []).find((c) => c.id === id);
    setState((prev) => {
      const isRemovedBill = (c) => c.deliveryChallanId === id || (dc?.challanBillId && c.id === dc.challanBillId);
      const reverted = new Set((prev.challans || []).filter((c) => isRemovedBill(c) && c.orderId).map((c) => c.orderId));
      return syncOrderStatuses(
        {
          ...prev,
          deliveryChallans: (prev.deliveryChallans || []).filter((c) => c.id !== id),
          challans: (prev.challans || []).filter((c) => !isRemovedBill(c)),
        },
        reverted
      );
    });
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- BROKERS ----------
  const saveBroker = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can add or edit brokers.' };
    const name = String(payload.name || '').trim();
    if (!name) return { ok: false, error: 'Please write the Broker Name.' };
    const commissionPct = round2(payload.commissionPct || 0);
    if (commissionPct < 0 || commissionPct > 100) return { ok: false, error: 'Commission % must be between 0 and 100.' };
    const record = {
      name,
      mobile: String(payload.mobile || '').trim(),
      city: String(payload.city || '').trim(),
      commissionPct,
      status: payload.status === 'Inactive' ? 'Inactive' : 'Active',
    };
    if (payload.id) {
      setState((prev) => ({ ...prev, brokers: (prev.brokers || []).map((b) => (b.id === payload.id ? { ...b, ...record } : b)) }));
      showToast('Saved successfully');
      return { ok: true, id: payload.id };
    }
    const broker = { id: makeId('BRK'), ...record, createdBy: actorName, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, brokers: [...(prev.brokers || []), broker] }));
    showToast('Saved successfully');
    return { ok: true, id: broker.id };
  };

  // ---------- EXPENSES ----------
  const EXPENSE_CATEGORIES = ['Transport', 'Labour', 'Broker Commission', 'Other'];
  const saveExpense = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can add expenses.' };
    if (!payload.date) return { ok: false, error: 'Please pick the Date.' };
    if (!EXPENSE_CATEGORIES.includes(payload.category)) return { ok: false, error: 'Please choose a Category.' };
    const amount = round2(payload.amount);
    if (amount <= 0) return { ok: false, error: 'Please enter an Amount greater than 0.' };
    if (payload.category === 'Broker Commission' && !payload.brokerId) return { ok: false, error: 'Please choose the Broker.' };
    const record = {
      date: payload.date,
      category: payload.category,
      amount,
      mode: ['Cash', 'Bank', 'UPI'].includes(payload.mode) ? payload.mode : 'Cash',
      brokerId: payload.category === 'Broker Commission' ? payload.brokerId : '',
      remarks: String(payload.remarks || '').trim(),
    };
    if (payload.id) {
      setState((prev) => ({
        ...prev,
        expenses: (prev.expenses || []).map((e) => (e.id === payload.id ? { ...e, ...record, updatedBy: actorName } : e)),
      }));
    } else {
      const expense = { id: makeId('EXP'), ...record, createdBy: actorName, createdAt: new Date().toISOString() };
      setState((prev) => ({ ...prev, expenses: [expense, ...(prev.expenses || [])] }));
    }
    showToast('Saved successfully');
    return { ok: true };
  };

  // "Pay Commission" creates a Broker Commission expense
  const payBrokerCommission = ({ brokerId, date, amount, mode, remarks }) =>
    saveExpense({ date, category: 'Broker Commission', amount, mode, brokerId, remarks: remarks || 'Commission paid' });

  const deleteExpense = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove expenses.' };
    setState((prev) => ({ ...prev, expenses: (prev.expenses || []).filter((e) => e.id !== id) }));
    showToast('Saved successfully');
    return { ok: true };
  };

  // ---------- RECEIPTS (money in RC-, money out PM-) ----------
  const saveReceipt = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can record money.' };
    const direction = payload.direction === 'out' ? 'out' : 'in';
    if (!payload.date) return { ok: false, error: 'Please pick the Date.' };
    if (!payload.partyId) return { ok: false, error: 'Please select the Party.' };
    const against = payload.against === 'yarn' ? 'yarn' : 'maal';
    const amount = round2(payload.amount);
    if (amount <= 0) return { ok: false, error: 'Please enter an Amount greater than 0.' };
    const record = {
      direction,
      date: payload.date,
      partyId: payload.partyId,
      against,
      amount,
      mode: ['Cash', 'Bank', 'UPI'].includes(payload.mode) ? payload.mode : 'Cash',
      reference: String(payload.reference || '').trim(),
      remarks: String(payload.remarks || '').trim(),
    };
    if (payload.id) {
      const existing = (state.receipts || []).find((r) => r.id === payload.id);
      if (!existing) return { ok: false, error: 'Entry not found.' };
      if (existing.orderId) return { ok: false, error: 'This is an order advance. Please change it from the Orders page.' };
      if (existing.direction !== direction) return { ok: false, error: 'Money In / Money Out cannot be changed. Remove it and add again.' };
      setState((prev) => ({
        ...prev,
        receipts: (prev.receipts || []).map((r) => (r.id === payload.id ? { ...r, ...record, updatedBy: actorName } : r)),
      }));
      showToast('Saved successfully');
      return { ok: true, no: existing.no };
    }
    const prefix = direction === 'in' ? 'RC' : 'PM';
    const no = nextNumber(prefix, (state.receipts || []).filter((r) => r.direction === direction), 'no');
    if ((state.receipts || []).some((r) => sameText(r.no, no))) return { ok: false, error: `Number ${no} already exists. Please try again.` };
    const receipt = { id: makeId('RCP'), no, ...record, createdBy: actorName, createdAt: new Date().toISOString() };
    setState((prev) => ({ ...prev, receipts: [receipt, ...(prev.receipts || [])] }));
    showToast(`Saved successfully. ${no}`);
    return { ok: true, no };
  };

  const deleteReceipt = (id) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove money entries.' };
    const r = (state.receipts || []).find((x) => x.id === id);
    if (r?.orderId) return { ok: false, error: 'This is an order advance. Change the advance on the Orders page.' };
    setState((prev) => ({ ...prev, receipts: (prev.receipts || []).filter((x) => x.id !== id) }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const renameSareeQuality = (oldName, newName) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can change qualities.' };
    const clean = String(newName || '').trim();
    if (!clean) return { ok: false, error: 'Please write the new Saree Quality name.' };
    if ((state.sareeQualities || []).some((q) => q !== oldName && sameText(q, clean))) {
      return { ok: false, error: 'Another Saree Quality already has this name.' };
    }
    const fix = (it) => (it.quality === oldName ? { ...it, quality: clean } : it);
    setState((prev) => ({
      ...prev,
      sareeQualities: (prev.sareeQualities || []).map((q) => (q === oldName ? clean : q)),
      sareeEntries: (prev.sareeEntries || []).map(fix),
      orders: (prev.orders || []).map((o) => (o.itemType === 'saree' ? fix(o) : o)),
      challans: (prev.challans || []).map((c) => ({ ...c, items: (c.items || []).map((it) => (it.kind === 'saree' ? fix(it) : it)) })),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const saveUser = (payload) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can manage users.' };
    const name = String(payload.name || '').trim();
    const pin = String(payload.pin || '').trim();
    const role = payload.role === 'admin' ? 'admin' : 'supervisor';

    if (!name) return { ok: false, error: 'Please write the User Name.' };
    if (!/^\d{4}$/.test(pin)) return { ok: false, error: 'PIN must be exactly 4 digits.' };

    if (payload.id) {
      setState((prev) => ({
        ...prev,
        users: (prev.users || []).map((u) =>
          u.id === payload.id ? { ...u, name, pin, role } : u
        ),
      }));
      showToast('Saved successfully');
      return { ok: true };
    }

    const newUser = {
      id: makeId('USR'),
      name,
      role,
      pin,
    };
    setState((prev) => ({
      ...prev,
      users: [...(prev.users || []), newUser],
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const deleteUser = (userId) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can remove users.' };
    const target = (state.users || []).find((u) => u.id === userId);
    if (!target) return { ok: false, error: 'User not found.' };
    if (target.role === 'admin') {
      return { ok: false, error: 'Admin account cannot be removed.' };
    }
    setState((prev) => ({
      ...prev,
      users: (prev.users || []).filter((u) => u.id !== userId),
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  const updateSettings = (newSettings) => {
    if (!isAdmin) return { ok: false, error: 'Only Admin can change settings.' };
    const days = Math.max(
      0,
      Math.min(30, Math.round(Number(newSettings.supervisorBackdateDays ?? state.settings?.supervisorBackdateDays ?? 2)))
    );
    const warpingRatePerMeter = round2(newSettings.warpingRatePerMeter ?? state.settings?.warpingRatePerMeter ?? 0);
    if (warpingRatePerMeter < 0) return { ok: false, error: 'Warping rate cannot be negative.' };
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...newSettings,
        supervisorBackdateDays: days,
        warpingRatePerMeter,
      },
    }));
    showToast('Saved successfully');
    return { ok: true };
  };

  return {
    addYarnQuality,
    renameYarnQuality,
    addClothQuality,
    renameClothQuality,
    saveParty,
    deleteParty,
    saveYarnPurchase,
    deleteYarnPurchase,
    saveKarigar,
    saveKarigarEntry,
    deleteKarigarEntry,
    addSareeQuality,
    saveSareeEntry,
    deleteSareeEntry,
    saveOperator,
    saveWarpingPerson,
    saveBeamEntry,
    deleteBeamEntry,
    saveWarpBill,
    deleteWarpBill,
    addWarpingTransaction,
    deleteWarpingTransaction,
    addKarigarTransaction,
    deleteKarigarTransaction,
    saveOrder,
    saveChallan,
    deleteChallan,
    saveFactory,
    deleteFactory,
    saveDeliveryChallan,
    deleteDeliveryChallan,
    saveBroker,
    saveExpense,
    payBrokerCommission,
    deleteExpense,
    saveReceipt,
    deleteReceipt,
    renameSareeQuality,
    deleteOrder,
    saveUser,
    deleteUser,
    updateSettings,
  };
};
