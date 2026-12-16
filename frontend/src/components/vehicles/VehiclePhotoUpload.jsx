import { Camera } from 'lucide-react';
import { AssetIcon } from '../common/Brand.jsx';

export default function VehiclePhotoUpload({ photo, onPhotoChange, onNotice }) {
  const choosePhoto = event => {
    const file = event.target.files?.[0];
    if (file) {
      onPhotoChange(URL.createObjectURL(file));
      onNotice('Vehicle photo added.');
    }
  };
  return <section className="card form-card photo-card"><div className="form-section-title"><h2>Vehicle Photo</h2><p>Optional. Add an image of the vehicle for this session.</p></div>{photo
    ? <div className="photo-preview"><img src={photo} alt="Selected vehicle"/><button type="button" className="secondary" onClick={() => onPhotoChange('')}>Remove photo</button></div>
    : <div className="photo-actions"><label className="upload-box"><AssetIcon name="upload" size={19}/><span>Upload an image</span><small>JPG or PNG, up to 10 MB</small><input type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto}/></label><button type="button" className="capture-button" onClick={() => onNotice('Camera capture is not available in this demo.')}><Camera size={18}/> Capture photo</button></div>}
  </section>;
}
