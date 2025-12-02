interface AffiliateWelcomeContext {
  name: string;
  referralCode: string;
  referralUrl: string;
  qrCodeDataUrl: string;
}

export const affiliateWelcomeTemplate = (
  context: AffiliateWelcomeContext,
): string => {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Bem-vindo ao Programa de Afiliados Golden Tiger!</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        background-color: #f4f4f4;
        color: #333;
        line-height: 1.6;
      }
      .container {
        max-width: 600px;
        margin: 20px auto;
        padding: 20px;
        background: #fff;
        border: 1px solid #ddd;
      }
      .header {
        background: #e0234e;
        color: #fff;
        padding: 10px;
        text-align: center;
        font-size: 24px;
      }
      .content {
        padding: 20px 0;
      }
      .qr-code {
        text-align: center;
        margin-top: 20px;
      }
      a {
        color: #e0234e;
      }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">Parabéns, ${context.name}!</div>
      <div class="content">
        <p>Você agora faz parte do nosso programa de afiliados!</p>
        <p>Seu código de referência exclusivo é: <strong>${context.referralCode}</strong></p>
        <p>Use o link abaixo para convidar novos jogadores e começar a ganhar comissões:</p>
        <p><a href="${context.referralUrl}">${context.referralUrl}</a></p>
        <div class="qr-code">
          <p>Ou compartilhe este QR Code:</p>
          <img src="${context.qrCodeDataUrl}" alt="QR Code de Referência" />
        </div>
        <p>Boas-vindas e bons ganhos!</p>
        <p>Equipe Golden Tiger 777</p>
      </div>
    </div>
  </body>
</html>
`;
};