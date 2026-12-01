"""Gera PDFs versionado e ATUAL a partir da documentação e do código local.

Uso: python scripts/gerar_documentacao.py
Opções --project, --source e --output permitem preparar a entrega fora do repo.
"""
import argparse
import hashlib
import json
import re
import shutil
from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether
from pypdf import PdfReader


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--project', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--source', type=Path)
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    project = args.project.resolve()
    source = args.source or project / 'docs/DOCUMENTACAO.json'
    output = args.output or project / 'docs'
    data = json.loads(source.read_text(encoding='utf-8-sig'))
    package = json.loads((project / 'package.json').read_text(encoding='utf-8-sig'))
    version, revision, date = package['version'], data['revision'], data['date']
    for token in (version, revision, date):
        if not re.fullmatch(r'[A-Za-z0-9.\-]+', token):
            raise ValueError('Identificador inválido para o arquivo de versão')
    paths = [project / x for x in ['package.json','package-lock.json','tsconfig.json','vite.config.ts','index.html','README.md','VALIDACAO.md']]
    for directory in ['src','public','server']:
        paths.extend(p for p in (project / directory).rglob('*') if p.is_file())
    manifest = {p.relative_to(project).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(paths) if p.is_file()}
    snapshot = hashlib.sha256(json.dumps(manifest, sort_keys=True).encode()).hexdigest()
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    filename = f'Confirme_Documentacao_v{version}_doc{revision}_{date}'
    versions = output / 'versoes'
    versions.mkdir(parents=True, exist_ok=True)
    destination = versions / (filename + '.pdf')
    metadata_path = versions / (filename + '.json')
    metadata = {'applicationVersion':version,'documentRevision':revision,'date':date,'timezone':data['timezone'],'sourceDocumentSha256':source_hash,'snapshotSha256':snapshot,'files':manifest}
    if destination.exists():
        if not metadata_path.exists() or json.loads(metadata_path.read_text(encoding='utf-8')) != metadata:
            raise RuntimeError('Esta revisão já existe com conteúdo diferente. Incremente revision antes de publicar.')
        shutil.copy2(destination, output / 'Confirme_Documentacao_ATUAL.pdf')
        print(f'Revisão já gerada: {destination}')
        return

    green = colors.HexColor('#123D32')
    accent = colors.HexColor('#16856A')
    muted = colors.HexColor('#52665C')
    mint = colors.HexColor('#E0EFE8')
    style = {
        'body': ParagraphStyle('Body',fontName='Helvetica',fontSize=10,leading=14.5,textColor=colors.HexColor('#182521'),spaceAfter=8),
        'h1': ParagraphStyle('H1',fontName='Helvetica-Bold',fontSize=20,leading=25,textColor=green,spaceAfter=18),
        'h2': ParagraphStyle('H2',fontName='Helvetica-Bold',fontSize=12,leading=16,textColor=green,spaceBefore=10,spaceAfter=7,keepWithNext=True),
        'small': ParagraphStyle('Small',fontName='Helvetica',fontSize=8.5,leading=12,textColor=muted,spaceAfter=8),
        'cell': ParagraphStyle('Cell',fontName='Helvetica',fontSize=9,leading=12,textColor=green),
        'th': ParagraphStyle('TH',fontName='Helvetica-Bold',fontSize=9,leading=12,textColor=colors.white),
        'title': ParagraphStyle('Title',fontName='Helvetica-Bold',fontSize=42,leading=48,textColor=green,spaceAfter=20),
        'subtitle': ParagraphStyle('Subtitle',fontName='Helvetica',fontSize=20,leading=27,textColor=green,spaceAfter=24),
    }
    def p(text, kind='body'):
        return Paragraph(escape(str(text)), style[kind])
    story = [Spacer(1,28*mm),p('CONFERE','title'),p(data['title'],'subtitle'),p('Antes de confiar, confirme.'),Spacer(1,12*mm)]
<<<<<<< Updated upstream
    cover = Table([[p('Autora','cell'),p('Gisele','cell')],[p('Aplicação','cell'),p(version,'cell')],[p('Revisão documental','cell'),p(revision,'cell')],[p('Data de referência','cell'),p(f'{date} | {data["timezone"]}','cell')],[p('Estado','cell'),p('MVP com consulta real de CNPJ','cell')]],colWidths=[48*mm,116*mm])
=======
<<<<<<< HEAD
    cover = Table([[p('Autora','cell'),p('Gisele','cell')],[p('Aplicação','cell'),p(version,'cell')],[p('Revisão documental','cell'),p(revision,'cell')],[p('Data de referência','cell'),p(f'{date} | {data["timezone"]}','cell')],[p('Estado','cell'),p(data.get('state','MVP com integração local de CNPJ e demonstrações'),'cell')]],colWidths=[48*mm,116*mm])
=======
    cover = Table([[p('Autora','cell'),p('Gisele','cell')],[p('Aplicação','cell'),p(version,'cell')],[p('Revisão documental','cell'),p(revision,'cell')],[p('Data de referência','cell'),p(f'{date} | {data["timezone"]}','cell')],[p('Estado','cell'),p('MVP com consulta real de CNPJ','cell')]],colWidths=[48*mm,116*mm])
>>>>>>> 044c760c9788e6fd242e324353ce3b642979eecd
>>>>>>> Stashed changes
    cover.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,-1),mint),('TOPPADDING',(0,0),(-1,-1),10),('BOTTOMPADDING',(0,0),(-1,-1),10),('LEFTPADDING',(0,0),(-1,-1),12),('VALIGN',(0,0),(-1,-1),'TOP')]))
    story += [cover,Spacer(1,14*mm),p('Leitura recomendada: produto e escopo; funcionalidades; arquitetura; API; segurança; validação; transferência entre IAs.','small'),p('Este documento registra o estado conhecido do projeto. Funcionalidade implementada não significa integração real nem teste concluído. As limitações estão explicitadas.','small'),p(f'Identificação da base de código: {snapshot[:20]}','small'),PageBreak()]
    for index, page in enumerate(data['pages']):
        story.append(p(page['title'],'h1'))
        for section in page['sections']:
            story.append(p(section['heading'],'h2'))
            for paragraph in section.get('paragraphs',[]):
                story.append(p(paragraph))
            for bullet in section.get('bullets',[]):
                story.append(p('- '+bullet))
            if 'table' in section:
                values = section['table']
                rows = [[p(c,'th') for c in values['headers']]] + [[p(c,'cell') for c in row] for row in values['rows']]
                table = Table(rows,colWidths=[65*mm,99*mm],repeatRows=1,hAlign='LEFT')
                table.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),green),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.HexColor('#F4F7F5'),colors.white]),('VALIGN',(0,0),(-1,-1),'TOP'),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('LINEBELOW',(0,0),(-1,-1),.3,colors.HexColor('#DCE5DF'))]))
                story.extend([table,Spacer(1,4*mm)])
        if index<len(data['pages'])-1: story.append(PageBreak())

    def frame(canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(accent)
        canvas.setLineWidth(1)
        canvas.line(23*mm,277*mm,187*mm,277*mm)
        canvas.setFont('Helvetica-Bold',8)
        canvas.setFillColor(green)
        canvas.drawString(23*mm,281*mm,'CONFERE / DOCUMENTAÇÃO DO PROJETO')
        canvas.setFont('Helvetica',8)
        canvas.setFillColor(muted)
        canvas.drawString(23*mm,15*mm,f'Gisele | v{version} | doc {revision} | {date}')
        canvas.drawRightString(187*mm,15*mm,f'Página {doc.page}')
        canvas.restoreState()

    doc = SimpleDocTemplate(str(destination),pagesize=A4,rightMargin=23*mm,leftMargin=23*mm,topMargin=27*mm,bottomMargin=24*mm,title='Confere - Documentação do projeto',author='Gisele',subject=data['title'])
    try:
        doc.build(story,onFirstPage=frame,onLaterPages=frame)
        reader = PdfReader(str(destination))
        texts = [page.extract_text() or '' for page in reader.pages]
        if len(texts)!=len(data['pages'])+1:
            raise RuntimeError(f'Esperadas {len(data["pages"])+1} páginas; geradas {len(texts)}. Revise o layout.')
        for i,page in enumerate(data['pages'],1):
            if page['title'] not in texts[i]: raise RuntimeError('Ordem de páginas incorreta')
        if any(len(text.strip())<100 for text in texts): raise RuntimeError('Página sem conteúdo legível')
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    metadata_path.write_text(json.dumps(metadata,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    shutil.copy2(destination,output/'Confirme_Documentacao_ATUAL.pdf')
    print(f'PDF gerado: {destination} | {len(reader.pages)} páginas | base {snapshot[:20]}')
    print('Próximo passo obrigatório: renderizar e conferir visualmente todas as páginas.')


if __name__=='__main__':
    main()
