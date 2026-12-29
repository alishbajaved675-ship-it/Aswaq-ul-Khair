import React from 'react';

export default function TeacherPageHeader({ icon: Icon, eyebrow, title, description, children }) {
  return <header className="teacher-shell-header">
    <div className="teacher-shell-heading">
      <span className="teacher-shell-icon"><Icon size={24}/></span>
      <div><small>{eyebrow}</small><h1>{title}</h1><p>{description}</p></div>
    </div>
    {children && <div className="teacher-shell-action">{children}</div>}
  </header>;
}
